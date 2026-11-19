import os
import json
import uuid
import asyncio
import hashlib
import logging
import secrets
from datetime import datetime, timezone, timedelta

import bcrypt
import jwt
import requests
from cryptography.fernet import Fernet
from fastapi import Request, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient

logger = logging.getLogger("core")

client = AsyncIOMotorClient(os.environ["MONGO_URL"], tz_aware=True)
db = client[os.environ["DB_NAME"]]
_fernet = Fernet(os.environ["DATA_ENCRYPTION_KEY"].encode())

ROLES = ["admin", "safeguarding_lead", "reviewer", "prayer_moderator"]
CASE_ROLES = ("admin", "safeguarding_lead", "reviewer")
CONFESSION_ROLES = ("admin", "safeguarding_lead")
PRAYER_ROLES = ("admin", "prayer_moderator")
JWT_ALGORITHM = "HS256"
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"


def now():
    return datetime.now(timezone.utc)


def iso():
    return now().isoformat()


def new_id():
    return str(uuid.uuid4())


def enc(value):
    return _fernet.encrypt(value.encode()).decode() if value else ""


def dec(value):
    return _fernet.decrypt(value.encode()).decode() if value else ""


def sha256_hex(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    return fwd.split(",")[0].strip() if fwd else (request.client.host if request.client else "unknown")


def _rand(n):
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(n))


def gen_case_id():
    return f"CG-{_rand(4)}-{_rand(4)}"


def gen_access_code():
    return "-".join(_rand(5) for _ in range(4))


def _norm_code(code: str) -> str:
    return "".join(ch for ch in code.upper() if ch.isalnum())


def hash_code(code: str) -> str:
    return sha256_hex((os.environ["JWT_SECRET"] + _norm_code(code)).encode())


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


def create_access_token(user_id: str, email: str, tv: int = 0) -> str:
    payload = {"sub": user_id, "email": email, "tv": tv, "exp": now() + timedelta(minutes=15), "type": "access"}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def create_refresh_token(user_id: str, tv: int = 0) -> str:
    payload = {"sub": user_id, "tv": tv, "exp": now() + timedelta(hours=8), "type": "refresh"}
    return jwt.encode(payload, os.environ["JWT_SECRET"], algorithm=JWT_ALGORITHM)


def public_user(user: dict) -> dict:
    return {k: user.get(k) for k in ("id", "email", "name", "role", "active", "created_at")}


async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid session")
    if payload.get("type") != "access":
        raise HTTPException(status_code=401, detail="Invalid session")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0, "password_hash": 0})
    if not user or not user.get("active", True) or payload.get("tv", 0) != user.get("token_version", 0):
        raise HTTPException(status_code=401, detail="Session no longer valid")
    return user


def require_roles(*roles):
    async def dep(request: Request):
        user = await get_current_user(request)
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Your role does not have access to this area.")
        return user
    return dep


_audit_lock = asyncio.Lock()


async def audit(actor: str, action: str, record_type: str, record_id: str, detail: str = ""):
    async with _audit_lock:
        last = await db.audit_events.find_one({}, {"_id": 0, "seq": 1, "hash": 1}, sort=[("seq", -1)])
        event = {
            "seq": (last["seq"] + 1) if last else 1,
            "actor": actor,
            "action": action,
            "record_type": record_type,
            "record_id": record_id,
            "detail": detail,
            "timestamp": iso(),
            "prev_hash": last["hash"] if last else "GENESIS",
        }
        event["hash"] = audit_hash(event)
        await db.audit_events.insert_one(event)


def audit_hash(event: dict) -> str:
    body = {k: event[k] for k in ("seq", "actor", "action", "record_type", "record_id", "detail", "timestamp", "prev_hash")}
    return sha256_hex(json.dumps(body, sort_keys=True).encode())


async def rate_limit(request: Request, bucket: str, limit: int, window_minutes: int):
    key = f"{bucket}:{sha256_hex(client_ip(request).encode())}"
    since = now() - timedelta(minutes=window_minutes)
    count = await db.rate_events.count_documents({"key": key, "at": {"$gte": since}})
    if count >= limit:
        raise HTTPException(status_code=429, detail="Too many attempts. Please wait a while and try again.")
    await db.rate_events.insert_one({"key": key, "at": now()})


STORAGE_BASE = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
STORAGE_URL = STORAGE_BASE.rstrip("/") + "/objstore/api/v1/storage"
_storage_key = None


def init_storage(force: bool = False):
    global _storage_key
    if _storage_key and not force:
        return _storage_key
    resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": os.environ.get("EMERGENT_LLM_KEY")}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key


def put_object(path: str, data: bytes, content_type: str) -> dict:
    for attempt in range(2):
        resp = requests.put(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": init_storage(force=attempt == 1), "Content-Type": content_type}, data=data, timeout=120)
        if resp.status_code != 404:
            break
    resp.raise_for_status()
    return resp.json()


def get_object(path: str):
    for attempt in range(2):
        resp = requests.get(f"{STORAGE_URL}/objects/{path}", headers={"X-Storage-Key": init_storage(force=attempt == 1)}, timeout=60)
        if resp.status_code != 404:
            break
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

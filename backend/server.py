from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

import asyncio
import logging
import os
from contextlib import suppress

from fastapi import FastAPI, APIRouter
from pymongo import ASCENDING, DESCENDING, IndexModel
from starlette.middleware.cors import CORSMiddleware

from core import db, client, iso, new_id, hash_password, init_storage
from routes_program import router as program_router, seed_program
from routes_auth import router as auth_router
from routes_public import router as public_router
from routes_staff import router as staff_router

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)

INDEXES: dict[str, list[IndexModel]] = {
    "users": [IndexModel([("email", ASCENDING)], name="email", unique=True), IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "login_attempts": [IndexModel([("identifier", ASCENDING)], name="identifier")],
    "rate_events": [IndexModel([("key", ASCENDING), ("at", DESCENDING)], name="key_at"), IndexModel([("at", ASCENDING)], name="at_ttl", expireAfterSeconds=86400)],
    "cases": [IndexModel([("case_id", ASCENDING)], name="case_id", unique=True), IndexModel([("created_at", DESCENDING)], name="created_desc"),
              IndexModel([("status", ASCENDING), ("urgency", ASCENDING)], name="status_urgency")],
    "reports": [IndexModel([("case_id", ASCENDING)], name="case_id", unique=True), IndexModel([("digest", ASCENDING)], name="digest")],
    "contacts": [IndexModel([("case_id", ASCENDING)], name="case_id", unique=True)],
    "confessions": [IndexModel([("case_id", ASCENDING)], name="case_id", unique=True)],
    "evidence": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("case_id", ASCENDING)], name="case_id")],
    "notes": [IndexModel([("case_id", ASCENDING), ("created_at", ASCENDING)], name="case_created")],
    "referrals": [IndexModel([("case_id", ASCENDING), ("created_at", ASCENDING)], name="case_created")],
    "supplements": [IndexModel([("case_id", ASCENDING), ("created_at", ASCENDING)], name="case_created")],
    "prayer_requests": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("status", ASCENDING), ("created_at", DESCENDING)], name="status_created")],
    "scriptures": [IndexModel([("id", ASCENDING)], name="id", unique=True), IndexModel([("order", ASCENDING)], name="order")],
    "audit_events": [IndexModel([("seq", ASCENDING)], name="seq", unique=True), IndexModel([("record_id", ASCENDING)], name="record_id")],
    "agency_contacts": [IndexModel([("case_id", ASCENDING), ("contacted_at", ASCENDING)], name="case_contacted")],
    "directory": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "settings": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
}

ADAPT_NOTE = "Adapted from KJV: divine names and pronouns capitalized"
SEED_VERSES = [
    ("Psalm 46:1", "God is our refuge and strength, a very present help in trouble.", "GOD is our refuge and strength, a very present help in trouble."),
    ("Micah 6:8", "He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?",
     "HE hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy GOD?"),
    ("Galatians 6:2", "Bear ye one another's burdens, and so fulfil the law of Christ.", ""),
    ("Proverbs 31:9", "Open thy mouth, judge righteously, and plead the cause of the poor and needy.", ""),
    ("Isaiah 1:17", "Learn to do well; seek judgment, relieve the oppressed, judge the fatherless, plead for the widow.", ""),
    ("Ephesians 4:32", "And be ye kind one to another, tenderhearted, forgiving one another, even as God for Christ's sake hath forgiven you.",
     "And be ye kind one to another, tenderhearted, forgiving one another, even as GOD for Christ's sake hath forgiven you."),
    ("Romans 12:21", "Be not overcome of evil, but overcome evil with good.", ""),
]


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)


async def seed() -> None:
    email = os.environ["ADMIN_EMAIL"].strip().lower()
    if not await db.users.find_one({"email": email}, {"_id": 1}):
        await db.users.insert_one({"id": new_id(), "email": email, "name": "Administrator", "role": "admin", "active": True,
                                   "password_hash": hash_password(os.environ["ADMIN_PASSWORD"]), "created_at": iso()})
    if await db.scriptures.count_documents({}) == 0:
        await db.scriptures.insert_many([{"id": new_id(), "reference": ref, "original_text": orig, "adapted_text": adapted,
                                          "adaptation_note": ADAPT_NOTE if adapted else "", "active": True, "order": i, "created_at": iso()}
                                         for i, (ref, orig, adapted) in enumerate(SEED_VERSES)])
    await seed_program("JESUS CHRIST FISHER OF MEN")


app = FastAPI()
api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root():
    return {"service": "community-concerns", "ok": True}


api_router.include_router(auth_router)
api_router.include_router(public_router)
api_router.include_router(staff_router)
api_router.include_router(program_router)
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ["FRONTEND_URL"]],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await ensure_indexes()
    await seed()
    try:
        await asyncio.to_thread(init_storage)
        logger.info("Storage initialized")
    except Exception as exc:
        logger.error("Storage init failed: %s", exc)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

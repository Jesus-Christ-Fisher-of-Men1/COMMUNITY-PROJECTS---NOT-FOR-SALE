import os
from datetime import timedelta

import jwt
from fastapi import APIRouter, Request, Response, HTTPException, Depends
from pydantic import BaseModel, Field

from core import (db, now, client_ip, verify_password, hash_password, create_access_token,
                  create_refresh_token, public_user, get_current_user, audit, JWT_ALGORITHM)

router = APIRouter(prefix="/auth")


class LoginIn(BaseModel):
    email: str = Field(min_length=3, max_length=200)
    password: str = Field(min_length=1, max_length=200)


class ChangePasswordIn(BaseModel):
    current_password: str
    new_password: str = Field(min_length=10, max_length=200)


def set_auth_cookies(response: Response, user: dict):
    tv = user.get("token_version", 0)
    response.set_cookie("access_token", create_access_token(user["id"], user["email"], tv), httponly=True, secure=True, samesite="none", max_age=900, path="/")
    response.set_cookie("refresh_token", create_refresh_token(user["id"], tv), httponly=True, secure=True, samesite="none", max_age=28800, path="/")


@router.post("/login")
async def login(body: LoginIn, request: Request, response: Response):
    email = body.email.strip().lower()
    ident = f"{client_ip(request)}:{email}"
    attempt = await db.login_attempts.find_one({"identifier": ident}, {"_id": 0})
    if attempt and attempt.get("locked_until") and attempt["locked_until"] > now():
        raise HTTPException(status_code=429, detail="Too many failed attempts. Try again in 15 minutes.")
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user or not user.get("active", True) or not verify_password(body.password, user["password_hash"]):
        count = (attempt or {}).get("count", 0) + 1
        update = {"count": count, "updated_at": now()}
        if count >= 5:
            update = {"count": 0, "locked_until": now() + timedelta(minutes=15), "updated_at": now()}
        await db.login_attempts.update_one({"identifier": ident}, {"$set": update}, upsert=True)
        await audit(f"anonymous:{email}", "auth.login_failed", "user", email)
        raise HTTPException(status_code=401, detail="Invalid email or password")
    await db.login_attempts.delete_many({"identifier": ident})
    set_auth_cookies(response, user)
    await audit(user["email"], "auth.login", "user", user["id"])
    return public_user(user)


@router.post("/logout")
async def logout(request: Request, response: Response):
    try:
        user = await get_current_user(request)
        await db.users.update_one({"id": user["id"]}, {"$inc": {"token_version": 1}})
        await audit(user["email"], "auth.logout", "user", user["id"])
    except HTTPException:
        pass
    response.delete_cookie("access_token", path="/", secure=True, samesite="none")
    response.delete_cookie("refresh_token", path="/", secure=True, samesite="none")
    return {"ok": True}


@router.get("/me")
async def me(user: dict = Depends(get_current_user)):
    return public_user(user)


@router.post("/refresh")
async def refresh(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, os.environ["JWT_SECRET"], algorithms=[JWT_ALGORITHM])
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Session expired")
    if payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid session")
    user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
    if not user or not user.get("active", True) or payload.get("tv", 0) != user.get("token_version", 0):
        raise HTTPException(status_code=401, detail="Session no longer valid")
    response.set_cookie("access_token", create_access_token(user["id"], user["email"], user.get("token_version", 0)), httponly=True, secure=True, samesite="none", max_age=900, path="/")
    return public_user(user)


@router.post("/change-password")
async def change_password(body: ChangePasswordIn, response: Response, user: dict = Depends(get_current_user)):
    full = await db.users.find_one({"id": user["id"]}, {"_id": 0})
    if not verify_password(body.current_password, full["password_hash"]):
        raise HTTPException(status_code=400, detail="Current password is incorrect")
    await db.users.update_one({"id": user["id"]}, {"$set": {"password_hash": hash_password(body.new_password)}, "$inc": {"token_version": 1}})
    set_auth_cookies(response, await db.users.find_one({"id": user["id"]}, {"_id": 0}))
    await audit(user["email"], "auth.password_changed", "user", user["id"])
    return {"ok": True}

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..auth import get_current_user, get_db
from ..geo import coarsen_geo, normalize_area
from ..model.user import (
    AuthResponse,
    LoginRequest,
    PublicUser,
    RegisterRequest,
    User,
)
from ..security import create_access_token, hash_password, verify_password
from ..util import new_id, normalize_username, now_iso

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=AuthResponse, status_code=201)
async def register(req: RegisterRequest, db=Depends(get_db)) -> AuthResponse:
    username = normalize_username(req.username)
    if len(username) < 3:
        raise HTTPException(status_code=422, detail="Username must be at least 3 characters")

    existing = await db["users"].find_one({"usernameLower": username})
    if existing:
        raise HTTPException(status_code=409, detail="Username already taken")

    user_id = new_id()
    created_at = now_iso()
    area = req.area.model_dump()
    geo = coarsen_geo(req.geo, fallback_label=area.get("label", ""))
    contact = req.contact.model_dump()
    # Only share email if explicitly opted-in AND contact mode allows it.
    if contact.get("mode") != "email_pal":
        contact["shareEmail"] = False
    if contact.get("mode") != "penpal":
        contact["sharePostal"] = False
        contact["postal"] = contact.get("postal", "") if contact.get("sharePostal") else ""

    doc = {
        "_id": user_id,
        "kind": "real",
        "username": username,
        "usernameLower": username,
        "displayName": req.displayName.strip(),
        "email": req.email,
        "passwordHash": hash_password(req.password),
        "avatar": req.avatar.model_dump(),
        "area": area,
        "geo": geo,
        "needs": req.needs,
        "interests": req.interests,
        "contact": contact,
        "lonelinessFocus": req.lonelinessFocus,
        "isDemo": False,
        "createdAt": created_at,
        "updatedAt": created_at,
    }

    await db["users"].insert_one(doc)
    token = create_access_token(user_id)
    return AuthResponse(token=token, user=PublicUser.from_user(User(**doc)))


@router.post("/login", response_model=AuthResponse)
async def login(req: LoginRequest, db=Depends(get_db)) -> AuthResponse:
    username = normalize_username(req.username)
    doc = await db["users"].find_one({"usernameLower": username})
    if not doc or not verify_password(req.password, doc.get("passwordHash", "")):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    user = User(**doc)
    token = create_access_token(user.id)
    return AuthResponse(token=token, user=PublicUser.from_user(user))


@router.get("/me", response_model=PublicUser)
async def me(user: User = Depends(get_current_user)) -> PublicUser:
    return PublicUser.from_user(user)


@router.post("/logout")
async def logout(user: User = Depends(get_current_user)) -> dict:
    # Stateless JWT: client discards token. No server session store in MVP.
    return {"ok": True}

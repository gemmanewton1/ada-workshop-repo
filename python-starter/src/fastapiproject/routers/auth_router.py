from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pymongo.errors import DuplicateKeyError

from ..auth import get_current_user, get_db
from ..db import ensure_indexes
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
    if len(username) > 40:
        raise HTTPException(status_code=422, detail="Username must be at most 40 characters")

    await ensure_indexes(db)

    # Check both canonical and legacy fields. `register` writes both.
    existing = await db["users"].find_one(
        {"$or": [{"usernameLower": username}, {"username": username}]}
    )
    if existing:
        raise HTTPException(status_code=409, detail="Username already taken")

    user_id = new_id()
    created_at = now_iso()
    area = req.area.model_dump()
    geo = coarsen_geo(req.geo, fallback_label=area.get("label", ""))
    contact = req.contact.model_dump()

    # Only share contact if explicitly opted-in AND mode allows it.
    if contact.get("mode") != "email_pal":
        contact["shareEmail"] = False
    if contact.get("mode") != "penpal":
        contact["sharePostal"] = False
        contact["postal"] = ""
    if not contact.get("shareEmail"):
        contact["shareEmail"] = False
    if not contact.get("sharePostal"):
        contact["sharePostal"] = False
        contact["postal"] = ""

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
        "joinedForums": req.joinedForums,
        "contact": contact,
        "lonelinessFocus": req.lonelinessFocus,
        "isDemo": False,
        "createdAt": created_at,
        "updatedAt": created_at,
    }

    # Build response pieces before inserting so serialization can't leave a
    # half-reported partial account. Insert is the only write.
    public_user = PublicUser.from_user(User(**doc))
    token = create_access_token(user_id)

    try:
        await db["users"].insert_one(doc)
    except DuplicateKeyError:
        # Race or unique-index collision despite find_one.
        raise HTTPException(status_code=409, detail="Username already taken")

    return AuthResponse(token=token, user=public_user)


@router.post("/login", response_model=AuthResponse)
async def login(req: LoginRequest, db=Depends(get_db)) -> AuthResponse:
    username = normalize_username(req.username)
    doc = await db["users"].find_one(
        {"$or": [{"usernameLower": username}, {"username": username}]}
    )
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

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import get_current_user, get_current_user_optional, get_db
from ..geo import coarsen_geo, grid_neighbors
from ..model.user import (
    AreaRequest,
    Avatar,
    OnboardingRequest,
    PublicUser,
    UpdateUserRequest,
    User,
)
from ..util import now_iso

router = APIRouter(prefix="/api/users", tags=["users"])


def _public(doc: dict) -> PublicUser:
    return PublicUser.from_user(User(**doc))


@router.get("/nearby", response_model=list[PublicUser])
async def nearby_users(
    cell: Optional[str] = Query(default=None),
    area: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    exclude_self: bool = Query(default=True),
    db=Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
) -> list[PublicUser]:
    query: dict = {"geo.hidden": {"$ne": True}}

    ors = []
    if cell:
        ors.append({"geo.cell": {"$in": grid_neighbors(cell)}})
    if area:
        ors.append({"area.label": {"$regex": area, "$options": "i"}})
        ors.append({"area.city": {"$regex": area, "$options": "i"}})
    if ors:
        query["$or"] = ors

    if exclude_self and current_user is not None:
        query["_id"] = {"$ne": current_user.id}

    cursor = db["users"].find(query).limit(limit)
    users = [PublicUser.from_user(User(**doc)) async for doc in cursor]

    # Hide anyone who opted out of the map even if query didn't filter.
    users = [u for u in users if not u.geo.hidden]
    return users


@router.get("/me", response_model=PublicUser)
async def get_me(user: User = Depends(get_current_user)) -> PublicUser:
    return PublicUser.from_user(user)


@router.get("/{user_id}", response_model=PublicUser)
async def get_user(user_id: str, db=Depends(get_db)) -> PublicUser:
    doc = await db["users"].find_one({"_id": user_id})
    if not doc:
        raise HTTPException(status_code=404, detail="User not found")
    return _public(doc)


@router.patch("/me", response_model=PublicUser)
async def update_me(req: UpdateUserRequest, user: User = Depends(get_current_user), db=Depends(get_db)) -> PublicUser:
    updates: dict = {"updatedAt": now_iso()}
    if req.displayName is not None:
        updates["displayName"] = req.displayName.strip()
    if req.email is not None:
        updates["email"] = req.email.strip().lower() or None
    if req.area is not None:
        updates["area"] = req.area.model_dump()
    if req.geo is not None:
        updates["geo"] = coarsen_geo(req.geo, fallback_label=req.area.label if req.area else user.area.label)
    if req.needs is not None:
        updates["needs"] = req.needs
    if req.interests is not None:
        updates["interests"] = req.interests
    if req.joinedForums is not None:
        updates["joinedForums"] = req.joinedForums
    if req.contact is not None:
        updates["contact"] = req.contact.model_dump()
    if req.avatar is not None:
        updates["avatar"] = req.avatar.model_dump()
    if req.lonelinessFocus is not None:
        updates["lonelinessFocus"] = req.lonelinessFocus

    await db["users"].update_one({"_id": user.id}, {"$set": updates})
    doc = await db["users"].find_one({"_id": user.id})
    return _public(doc)


@router.post("/me/avatar", response_model=PublicUser)
async def set_avatar(avatar: Avatar, user: User = Depends(get_current_user), db=Depends(get_db)) -> PublicUser:
    await db["users"].update_one(
        {"_id": user.id},
        {"$set": {"avatar": avatar.model_dump(), "updatedAt": now_iso()}},
    )
    doc = await db["users"].find_one({"_id": user.id})
    return _public(doc)


@router.post("/me/area", response_model=PublicUser)
async def set_area(req: AreaRequest, user: User = Depends(get_current_user), db=Depends(get_db)) -> PublicUser:
    area = req.area.model_dump()
    geo = coarsen_geo(req.geo, fallback_label=area.get("label", ""))
    await db["users"].update_one(
        {"_id": user.id},
        {"$set": {"area": area, "geo": geo, "updatedAt": now_iso()}},
    )
    doc = await db["users"].find_one({"_id": user.id})
    return _public(doc)


@router.post("/me/onboarding", response_model=PublicUser)
async def onboarding(req: OnboardingRequest, user: User = Depends(get_current_user), db=Depends(get_db)) -> PublicUser:
    area = req.area.model_dump()
    geo = coarsen_geo(req.geo, fallback_label=area.get("label", ""))
    await db["users"].update_one(
        {"_id": user.id},
        {
            "$set": {
                "area": area,
                "geo": geo,
                "needs": req.needs,
                "interests": req.interests,
                "joinedForums": req.joinedForums,
                "contact": req.contact.model_dump(),
                "avatar": req.avatar.model_dump(),
                "lonelinessFocus": req.lonelinessFocus,
                "updatedAt": now_iso(),
            }
        },
    )
    doc = await db["users"].find_one({"_id": user.id})
    return _public(doc)


@router.delete("/me", status_code=204)
async def delete_me(user: User = Depends(get_current_user), db=Depends(get_db)) -> None:
    await db["users"].delete_one({"_id": user.id})
    await db["posts"].update_many({"authorId": user.id}, {"$set": {"deleted": True, "authorName": "Deleted user"}})
    await db["pal_requests"].delete_many({"$or": [{"fromUser": user.id}, {"toUser": user.id}]})
    await db["pals"].delete_many({"$or": [{"userA": user.id}, {"userB": user.id}]})
    await db["messages"].delete_many({"$or": [{"senderId": user.id}, {"recipientId": user.id}]})

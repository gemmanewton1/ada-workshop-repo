from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import get_current_user, get_db
from ..geo import coarsen_geo
from ..model.user import OnboardingRequest, PublicUser, User
from ..util import now_iso

router = APIRouter(tags=["onboarding"])


@router.post("/api/onboarding", response_model=PublicUser)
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
    return PublicUser.from_user(User(**doc))

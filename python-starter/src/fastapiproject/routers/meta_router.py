from __future__ import annotations

from fastapi import APIRouter, Depends

from ..auth import get_db

router = APIRouter(tags=["meta"])


@router.get("/api/health")
async def health() -> dict:
    return {"ok": True}


@router.get("/api/demo")
async def demo(db=Depends(get_db)) -> dict:
    demo_count = await db["users"].count_documents({"isDemo": True})
    real_count = await db["users"].count_documents({"isDemo": {"$ne": True}})
    forum_count = await db["forums"].count_documents({})
    return {
        "demoAccounts": demo_count,
        "realAccounts": real_count,
        "forums": forum_count,
        "demoOnly": True,
        # No secrets. Demo accounts are seeded; passwords are never returned.
        "note": "Demo only. No real safeguarding, age verification, or production moderation.",
    }

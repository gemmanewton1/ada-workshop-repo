from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import get_current_user, get_db
from ..model.forum import Forum, ForumCreate
from ..model.user import User
from ..util import new_id, now_iso, slugify

router = APIRouter(prefix="/api/forums", tags=["forums"])


@router.get("", response_model=list[Forum])
async def list_forums(
    kind: Optional[str] = Query(default=None),
    area: Optional[str] = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    db=Depends(get_db),
) -> list[Forum]:
    query: dict = {}
    if kind in ("local", "topic"):
        query["kind"] = kind
    if area:
        query["$or"] = [
            {"areaLabel": {"$regex": area, "$options": "i"}},
            {"areaCell": area},
        ]
    cursor = db["forums"].find(query).limit(limit)
    return [Forum(**doc) async for doc in cursor]


@router.post("", response_model=Forum, status_code=201)
async def create_forum(req: ForumCreate, user: User = Depends(get_current_user), db=Depends(get_db)) -> Forum:
    created_at = now_iso()
    slug = slugify(req.slug or req.name)
    # Ensure slug uniqueness with a suffix if needed.
    base_slug = slug
    n = 1
    while await db["forums"].find_one({"slug": slug}):
        n += 1
        slug = f"{base_slug}-{n}"

    doc = {
        "_id": new_id(),
        "slug": slug,
        "name": req.name,
        "kind": req.kind,
        "areaCell": req.areaCell,
        "areaLabel": req.areaLabel,
        "topic": req.topic,
        "description": req.description,
        "createdBy": user.id,
        "isDemo": user.isDemo,
        "memberCount": 0,
        "createdAt": created_at,
        "updatedAt": created_at,
    }
    await db["forums"].insert_one(doc)
    return Forum(**doc)


@router.get("/{forum_id}", response_model=Forum)
async def get_forum(forum_id: str, db=Depends(get_db)) -> Forum:
    doc = await db["forums"].find_one({"_id": forum_id}) or await db["forums"].find_one({"slug": forum_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Forum not found")
    return Forum(**doc)

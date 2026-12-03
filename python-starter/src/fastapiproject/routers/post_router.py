from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import get_current_user, get_db
from ..model.forum import Post, PostCreate, PostUpdate
from ..model.user import User
from ..util import new_id, now_iso

router = APIRouter(tags=["posts"])


async def _author_view(db, author_id: str) -> tuple[str, str, dict | None]:
    if not author_id:
        return ("", "", None)
    doc = await db["users"].find_one({"_id": author_id})
    if not doc:
        return ("Deleted user", "", None)
    username = doc.get("username") or ""
    display_name = doc.get("displayName") or username or ""
    return (display_name, username, doc.get("avatar"))


async def _find_forum(db, forum_id: str):
    return await db["forums"].find_one({"$or": [{"_id": forum_id}, {"slug": forum_id}]})


@router.get("/api/forums/{forum_id}/posts", response_model=list[Post])
async def list_posts(
    forum_id: str,
    limit: int = Query(default=50, ge=1, le=200),
    cursor: str | None = Query(default=None),
    db=Depends(get_db),
) -> list[Post]:
    forum = await _find_forum(db, forum_id)
    canonical_forum_id = (forum or {}).get("_id", forum_id)

    query: dict = {"forumId": canonical_forum_id, "deleted": {"$ne": True}}
    if cursor:
        query["createdAt"] = {"$lt": cursor}
    docs = await db["posts"].find(query).sort("createdAt", -1).limit(limit).to_list(length=limit)
    out: list[Post] = []
    for doc in docs:
        name, username, avatar = await _author_view(db, doc.get("authorId", ""))
        out.append(Post(**doc, authorName=name, authorUsername=username, authorAvatar=avatar))
    return out


@router.post("/api/forums/{forum_id}/posts", response_model=Post, status_code=201)
async def create_post(forum_id: str, req: PostCreate, user: User = Depends(get_current_user), db=Depends(get_db)) -> Post:
    forum = await _find_forum(db, forum_id)
    if not forum:
        raise HTTPException(status_code=404, detail="Forum not found")

    canonical_forum_id = forum["_id"]
    parent_id = (req.parentId or "").strip()
    if parent_id:
        parent = await db["posts"].find_one({"_id": parent_id})
        if not parent or parent.get("deleted"):
            raise HTTPException(status_code=404, detail="The post you replied to was not found")
        if parent.get("forumId") != canonical_forum_id:
            raise HTTPException(status_code=400, detail="You can only reply to posts in this forum")
        if parent.get("parentId"):
            raise HTTPException(status_code=400, detail="Replies can only be one level deep")

    created_at = now_iso()
    doc = {
        "_id": new_id(),
        "forumId": canonical_forum_id,
        "authorId": user.id,
        "body": req.body,
        "parentId": parent_id,
        "createdAt": created_at,
        "updatedAt": created_at,
        "deleted": False,
    }
    await db["posts"].insert_one(doc)
    name, username, avatar = await _author_view(db, user.id)
    return Post(**doc, authorName=name, authorUsername=username, authorAvatar=avatar)


@router.patch("/api/posts/{post_id}", response_model=Post)
async def update_post(post_id: str, req: PostUpdate, user: User = Depends(get_current_user), db=Depends(get_db)) -> Post:
    doc = await db["posts"].find_one({"_id": post_id})
    if not doc or doc.get("deleted"):
        raise HTTPException(status_code=404, detail="Post not found")
    if doc.get("authorId") != user.id:
        raise HTTPException(status_code=403, detail="You can only edit your own posts")
    await db["posts"].update_one({"_id": post_id}, {"$set": {"body": req.body, "updatedAt": now_iso()}})
    doc = await db["posts"].find_one({"_id": post_id})
    name, username, avatar = await _author_view(db, doc.get("authorId", ""))
    return Post(**doc, authorName=name, authorUsername=username, authorAvatar=avatar)


@router.delete("/api/posts/{post_id}", status_code=204)
async def delete_post(post_id: str, user: User = Depends(get_current_user), db=Depends(get_db)) -> None:
    doc = await db["posts"].find_one({"_id": post_id})
    if not doc or doc.get("deleted"):
        raise HTTPException(status_code=404, detail="Post not found")
    if doc.get("authorId") != user.id:
        raise HTTPException(status_code=403, detail="You can only delete your own posts")
    now = now_iso()
    await db["posts"].update_one({"_id": post_id}, {"$set": {"deleted": True, "updatedAt": now}})
    # Replies only exist beneath a top-level post, so remove them with their parent.
    if not doc.get("parentId"):
        await db["posts"].update_many(
            {"parentId": post_id, "deleted": {"$ne": True}},
            {"$set": {"deleted": True, "updatedAt": now}},
        )

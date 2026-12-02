from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from ..auth import get_current_user, get_db
from ..model.message import (
    MESSAGE_TTL_DAYS,
    DirectMessage,
    DirectMessageCreate,
    DirectMessageThread,
)
from ..model.user import User
from ..util import new_id

router = APIRouter(prefix="/api/messages", tags=["messages"])


def _pair_key(user_a: str, user_b: str) -> str:
    a, b = sorted([user_a, user_b])
    return f"{a}:{b}"


def _allows_dm(contact: dict | None) -> bool:
    c = contact or {}
    if "allowDm" in c:
        return bool(c.get("allowDm"))
    return c.get("mode", "direct_message") != "forum_only"


async def _ensure_ttl_index(db) -> None:
    try:
        await db["messages"].create_index(
            "expiresAt",
            expireAfterSeconds=0,
            name="ttl_messages_expiresAt",
        )
        await db["messages"].create_index(
            [("pairKey", 1), ("createdAt", 1)],
            name="idx_messages_pair_created",
        )
    except Exception:
        # Mocked/in-memory DBs in unit tests may not implement full index args.
        pass


async def _get_pal_between(db, user_id: str, other_id: str) -> dict | None:
    a, b = sorted([user_id, other_id])
    return await db["pals"].find_one({"userA": a, "userB": b})


def _is_not_expired(doc: dict, now_dt: datetime) -> bool:
    exp = doc.get("expiresAt")
    if exp is None:
        return True
    if isinstance(exp, str):
        try:
            exp = datetime.fromisoformat(exp)
        except ValueError:
            return True
    if isinstance(exp, datetime):
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        return exp > now_dt
    return True


@router.get("/threads", response_model=list[DirectMessageThread])
async def list_threads(
    user: User = Depends(get_current_user),
    db=Depends(get_db),
) -> list[DirectMessageThread]:
    pal_docs = await db["pals"].find(
        {"$or": [{"userA": user.id}, {"userB": user.id}]}
    ).to_list(length=200)

    now_dt = datetime.now(timezone.utc)
    me_doc = await db["users"].find_one({"_id": user.id})
    me_allows = _allows_dm((me_doc or {}).get("contact"))

    seen_peers: set[str] = set()
    threads: list[DirectMessageThread] = []

    for pal in pal_docs:
        other_id = pal["userB"] if pal.get("userA") == user.id else pal["userA"]
        if not other_id or other_id in seen_peers:
            continue
        seen_peers.add(other_id)

        other_doc = await db["users"].find_one({"_id": other_id})
        other_allows = _allows_dm((other_doc or {}).get("contact")) if other_doc else False

        pair = _pair_key(user.id, other_id)
        msgs = await db["messages"].find({"pairKey": pair}).to_list(length=200)
        active_msgs = [m for m in msgs if _is_not_expired(m, now_dt)]
        active_msgs.sort(key=lambda m: m.get("createdAt", ""))
        latest = DirectMessage(**active_msgs[-1]) if active_msgs else None

        threads.append(
            DirectMessageThread(
                palId=pal.get("_id", ""),
                otherUserId=other_id,
                kind=pal.get("kind", "direct_message"),
                canMessage=bool(me_allows and other_allows),
                lastMessage=latest,
            )
        )

    threads.sort(
        key=lambda t: t.lastMessage.createdAt if t.lastMessage else "",
        reverse=True,
    )
    return threads


@router.get("/{other_user_id}", response_model=list[DirectMessage])
async def list_messages(
    other_user_id: str,
    limit: int = Query(default=50, ge=1, le=100),
    user: User = Depends(get_current_user),
    db=Depends(get_db),
) -> list[DirectMessage]:
    if other_user_id == user.id:
        raise HTTPException(status_code=400, detail="Cannot view messages with yourself")

    pal = await _get_pal_between(db, user.id, other_user_id)
    if not pal:
        raise HTTPException(status_code=403, detail="Connect as pals before viewing direct messages")

    now_dt = datetime.now(timezone.utc)
    pair = _pair_key(user.id, other_user_id)
    docs = await db["messages"].find({"pairKey": pair}).to_list(length=200)
    active = [d for d in docs if _is_not_expired(d, now_dt)]
    active.sort(key=lambda d: d.get("createdAt", ""))
    return [DirectMessage(**d) for d in active[-limit:]]


@router.post("/{other_user_id}", response_model=DirectMessage, status_code=201)
async def send_message(
    other_user_id: str,
    req: DirectMessageCreate,
    user: User = Depends(get_current_user),
    db=Depends(get_db),
) -> DirectMessage:
    if other_user_id == user.id:
        raise HTTPException(status_code=400, detail="Cannot send a direct message to yourself")

    other = await db["users"].find_one({"_id": other_user_id})
    if not other:
        raise HTTPException(status_code=404, detail="User not found")

    pal = await _get_pal_between(db, user.id, other_user_id)
    if not pal:
        raise HTTPException(status_code=403, detail="Connect as pals before sending direct messages")

    me_doc = await db["users"].find_one({"_id": user.id})
    if not (_allows_dm((me_doc or {}).get("contact")) and _allows_dm(other.get("contact"))):
        raise HTTPException(
            status_code=403,
            detail="Direct messaging is turned off for one of the members",
        )

    await _ensure_ttl_index(db)

    now_dt = datetime.now(timezone.utc)
    expires_dt = now_dt + timedelta(days=MESSAGE_TTL_DAYS)
    doc = {
        "_id": new_id(),
        "pairKey": _pair_key(user.id, other_user_id),
        "senderId": user.id,
        "recipientId": other_user_id,
        "body": req.body,
        "createdAt": now_dt.isoformat(),
        "expiresAt": expires_dt,
    }
    await db["messages"].insert_one(doc)
    return DirectMessage(**doc)

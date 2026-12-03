from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException

from ..auth import get_current_user, get_db
from ..model.pal import (
    ContactReveal,
    Pal,
    PalRequest,
    PalRequestCreate,
    PalRequestUpdate,
)
from ..model.user import User
from ..util import new_id, now_iso

router = APIRouter(prefix="/api/pals", tags=["pals"])


@router.post("/requests", response_model=PalRequest, status_code=201)
async def create_request(req: PalRequestCreate, user: User = Depends(get_current_user), db=Depends(get_db)) -> PalRequest:
    if req.toUser == user.id:
        raise HTTPException(status_code=400, detail="You cannot send a pal request to yourself")
    target = await db["users"].find_one({"_id": req.toUser})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    target_contact = target.get("contact") or {}
    target_mode = target_contact.get("mode", "direct_message")
    accepts_requests = target_contact.get("allowPalRequests", target_mode != "forum_only")
    if not accepts_requests:
        raise HTTPException(status_code=403, detail="This member is not accepting pal requests right now")

    if req.kind == "direct_message":
        accepts_dm = target_contact.get("allowDm", target_mode != "forum_only")
        if not accepts_dm:
            raise HTTPException(status_code=403, detail="This member is not accepting direct messages right now")

    a, b = sorted([user.id, req.toUser])
    already_pals = await db["pals"].find_one({"userA": a, "userB": b})
    if already_pals:
        raise HTTPException(status_code=409, detail="You are already connected as pals")

    # Prevent duplicate pending requests in either direction for the same kind.
    duplicate = await db["pal_requests"].find_one(
        {
            "kind": req.kind,
            "status": "pending",
            "$or": [
                {"fromUser": user.id, "toUser": req.toUser},
                {"fromUser": req.toUser, "toUser": user.id},
            ],
        }
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="A pending request already exists")

    created_at = now_iso()
    doc = {
        "_id": new_id(),
        "fromUser": user.id,
        "toUser": req.toUser,
        "kind": req.kind,
        "message": req.message,
        "status": "pending",
        "createdAt": created_at,
        "updatedAt": created_at,
    }
    await db["pal_requests"].insert_one(doc)
    return PalRequest(**doc)


@router.get("/requests", response_model=list[PalRequest])
async def list_requests(user: User = Depends(get_current_user), db=Depends(get_db)) -> list[PalRequest]:
    docs = await db["pal_requests"].find(
        {"$or": [{"toUser": user.id}, {"fromUser": user.id}]}
    ).to_list(length=200)
    return [PalRequest(**doc) for doc in docs]


@router.patch("/requests/{request_id}", response_model=PalRequest)
async def update_request(request_id: str, req: PalRequestUpdate, user: User = Depends(get_current_user), db=Depends(get_db)) -> PalRequest:
    doc = await db["pal_requests"].find_one({"_id": request_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Request not found")
    if doc.get("toUser") != user.id:
        raise HTTPException(status_code=403, detail="Only the recipient can respond")
    if doc.get("status") != "pending":
        raise HTTPException(status_code=409, detail="Request already responded to")
    if req.status not in ("accepted", "declined"):
        raise HTTPException(status_code=422, detail="Status must be accepted or declined")

    await db["pal_requests"].update_one(
        {"_id": request_id},
        {"$set": {"status": req.status, "updatedAt": now_iso()}},
    )
    doc = await db["pal_requests"].find_one({"_id": request_id})

    if req.status == "accepted":
        a, b = sorted([doc["fromUser"], doc["toUser"]])
        existing = await db["pals"].find_one({"userA": a, "userB": b, "kind": doc["kind"]})
        if not existing:
            await db["pals"].insert_one(
                {
                    "_id": new_id(),
                    "userA": a,
                    "userB": b,
                    "kind": doc["kind"],
                    "createdAt": now_iso(),
                }
            )

    return PalRequest(**doc)


@router.get("", response_model=list[Pal])
async def list_pals(user: User = Depends(get_current_user), db=Depends(get_db)) -> list[Pal]:
    docs = await db["pals"].find(
        {"$or": [{"userA": user.id}, {"userB": user.id}]}
    ).to_list(length=200)
    return [Pal(**doc) for doc in docs]


@router.get("/{pal_id}/contact", response_model=ContactReveal)
async def pal_contact(pal_id: str, user: User = Depends(get_current_user), db=Depends(get_db)) -> ContactReveal:
    doc = await db["pals"].find_one({"_id": pal_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Pal not found")
    if user.id not in (doc.get("userA"), doc.get("userB")):
        raise HTTPException(status_code=403, detail="Not your pal")

    other_id = doc["userB"] if doc.get("userA") == user.id else doc["userA"]
    other = await db["users"].find_one({"_id": other_id})
    if not other:
        raise HTTPException(status_code=404, detail="User not found")

    me = await db["users"].find_one({"_id": user.id})
    me_contact = (me or {}).get("contact", {})
    other_contact = other.get("contact", {})
    kind = doc["kind"]

    email: Optional[str] = None
    postal: Optional[str] = None
    if kind == "email_pal" and me_contact.get("shareEmail") and other_contact.get("shareEmail"):
        email = other.get("email")
    if kind == "penpal" and me_contact.get("sharePostal") and other_contact.get("sharePostal"):
        postal = other_contact.get("postal") or None

    return ContactReveal(kind=kind, email=email, postal=postal)

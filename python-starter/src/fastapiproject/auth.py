from __future__ import annotations

from typing import Optional

from fastapi import Depends, Header, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase

from .db import get_database
from .model.user import User
from .security import decode_access_token


def get_db() -> AsyncIOMotorDatabase:
    return get_database()


def _token_from_header(authorization: Optional[str]) -> Optional[str]:
    if not authorization:
        return None
    scheme, _, token = authorization.partition(" ")
    if scheme.lower() != "bearer" or not token:
        return None
    return token


async def get_current_user(
    authorization: Optional[str] = Header(default=None),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> User:
    token = _token_from_header(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Missing authentication token")
    user_id = decode_access_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    doc = await db["users"].find_one({"_id": user_id})
    if not doc:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**doc)


async def get_current_user_optional(
    authorization: Optional[str] = Header(default=None),
    db: AsyncIOMotorDatabase = Depends(get_db),
) -> Optional[User]:
    try:
        return await get_current_user(authorization=authorization, db=db)
    except HTTPException:
        return None

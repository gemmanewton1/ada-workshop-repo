from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

PalKind = Literal["penpal", "email_pal"]
PalStatus = Literal["pending", "accepted", "declined"]


class PalRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str = Field(default="", alias="_id")
    fromUser: str
    toUser: str
    kind: PalKind = "penpal"
    message: str = ""
    status: PalStatus = "pending"
    createdAt: str = ""
    updatedAt: str = ""


class PalRequestCreate(BaseModel):
    toUser: str
    kind: PalKind = "penpal"
    message: str = Field(default="", max_length=500)


class PalRequestUpdate(BaseModel):
    status: PalStatus


class Pal(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str = Field(default="", alias="_id")
    userA: str
    userB: str
    kind: PalKind = "penpal"
    createdAt: str = ""


class ContactReveal(BaseModel):
    """Only returned on mutual accept + opted-in."""

    kind: PalKind
    email: Optional[str] = None
    postal: Optional[str] = None

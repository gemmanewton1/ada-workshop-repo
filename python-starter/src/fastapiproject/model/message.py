from __future__ import annotations

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

MESSAGE_TTL_DAYS = 7


class DirectMessage(BaseModel):
    """Ephemeral 7-day rolling direct message between mutually accepted pals."""

    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str = Field(default="", alias="_id")
    pairKey: str
    senderId: str
    recipientId: str
    body: str
    createdAt: str
    expiresAt: str = ""

    @field_validator("expiresAt", mode="before")
    @classmethod
    def coerce_expires_at(cls, v: object) -> str:
        if isinstance(v, datetime):
            return v.isoformat()
        return str(v or "")


class DirectMessageCreate(BaseModel):
    body: str = Field(..., min_length=1, max_length=1000)

    @field_validator("body", mode="before")
    @classmethod
    def strip_body(cls, v: object) -> object:
        return v.strip() if isinstance(v, str) else v


class DirectMessageThread(BaseModel):
    """Lightweight thread summary derived from accepted pals + latest message."""

    palId: str
    otherUserId: str
    kind: str = "direct_message"
    canMessage: bool = True
    lastMessage: Optional[DirectMessage] = None

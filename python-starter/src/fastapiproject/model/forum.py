from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field

ForumKind = Literal["local", "topic"]


class Forum(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str = Field(default="", alias="_id")
    slug: str
    name: str = Field(..., min_length=1, max_length=120)
    kind: ForumKind = "topic"
    areaCell: str = ""
    areaLabel: str = ""
    topic: str = ""
    description: str = ""
    createdBy: str = ""
    isDemo: bool = False
    memberCount: int = 0
    createdAt: str = ""
    updatedAt: str = ""


class ForumCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    kind: ForumKind = "topic"
    areaCell: str = ""
    areaLabel: str = ""
    topic: str = ""
    description: str = ""
    slug: Optional[str] = None


class Post(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str = Field(default="", alias="_id")
    forumId: str
    authorId: str
    body: str = Field(..., min_length=1, max_length=2000)
    parentId: str = ""
    createdAt: str = ""
    updatedAt: str = ""
    deleted: bool = False
    authorName: str = ""
    authorUsername: str = ""
    authorAvatar: Optional[dict] = None


class PostCreate(BaseModel):
    body: str = Field(..., min_length=1, max_length=2000)
    parentId: Optional[str] = None


class PostUpdate(BaseModel):
    body: str = Field(..., min_length=1, max_length=2000)

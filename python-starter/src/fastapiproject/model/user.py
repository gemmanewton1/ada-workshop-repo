from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ContactMode = Literal["forum_only", "direct_message", "penpal", "email_pal"]
UserKind = Literal["real", "demo"]
GeoPrecision = Literal["1km", "5km", "hidden"]
LonelinessFocus = Literal["youth", "elderly"]

DEFAULT_NEEDS = ["listening", "local-activity", "penpal", "email-pal"]
DEFAULT_INTERESTS = ["gardening", "reading", "walking"]


class Avatar(BaseModel):
    """Small, self-hosted bitmoji-like avatar. Stored on server. Not secret."""

    model_config = ConfigDict(extra="ignore")

    skin: str = "warm"
    hair: str = "short"
    hairColor: str = "black"
    eyes: str = "happy"
    mouth: str = "smile"
    accessory: str = "none"
    expression: str = "smile"
    background: str = "blue"
    style: Literal["avataaars", "custom"] = "custom"


class Area(BaseModel):
    model_config = ConfigDict(extra="ignore")

    label: str = ""
    city: str = ""
    region: str = ""
    country: str = ""


class Geo(BaseModel):
    """Coarse location. No exact coordinates are stored or returned."""

    model_config = ConfigDict(extra="ignore")

    cell: str = ""
    lat: Optional[float] = None
    lon: Optional[float] = None
    precision: GeoPrecision = "5km"
    hidden: bool = False
    label: str = ""


class ContactPreferences(BaseModel):
    model_config = ConfigDict(extra="ignore")

    mode: ContactMode = "direct_message"
    allowForums: bool = True
    allowDm: bool = True
    allowPalRequests: bool = True
    shareEmail: bool = False
    sharePostal: bool = False
    postal: str = ""


class PublicContact(BaseModel):
    mode: ContactMode = "direct_message"
    allowForums: bool = True
    allowDm: bool = True
    allowPalRequests: bool = True


class PublicUser(BaseModel):
    """Safe public view. Never includes email, passwordHash, postal, exact geo."""

    model_config = ConfigDict(extra="ignore")

    id: str = ""
    kind: UserKind = "real"
    username: str = ""
    displayName: str = ""
    avatar: Avatar = Field(default_factory=Avatar)
    area: Area = Field(default_factory=Area)
    geo: Geo = Field(default_factory=Geo)
    needs: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    joinedForums: list[str] = Field(default_factory=list)
    contact: PublicContact = Field(default_factory=PublicContact)
    lonelinessFocus: list[LonelinessFocus] = Field(default_factory=lambda: ["youth", "elderly"])
    isDemo: bool = False
    createdAt: str = ""

    @classmethod
    def from_user(cls, user: "User") -> "PublicUser":
        geo = user.geo.model_dump()
        # Belt-and-braces: never expose anything but coarse cell info.
        safe_geo = {
            "cell": geo.get("cell", ""),
            "lat": geo.get("lat"),
            "lon": geo.get("lon"),
            "precision": geo.get("precision", "5km"),
            "hidden": bool(geo.get("hidden", False)),
            "label": geo.get("label", ""),
        }
        c_set = user.contact.model_fields_set
        allow_forums = user.contact.allowForums if "allowForums" in c_set else True
        allow_dm = (
            user.contact.allowDm
            if "allowDm" in c_set
            else user.contact.mode != "forum_only"
        )
        allow_pal_requests = (
            user.contact.allowPalRequests
            if "allowPalRequests" in c_set
            else user.contact.mode != "forum_only"
        )
        return cls(
            id=user.id,
            kind=user.kind,
            username=user.username,
            displayName=user.displayName,
            avatar=user.avatar,
            area=user.area,
            geo=safe_geo,
            needs=user.needs,
            interests=user.interests,
            joinedForums=user.joinedForums,
            contact=PublicContact(
                mode=user.contact.mode,
                allowForums=allow_forums,
                allowDm=allow_dm,
                allowPalRequests=allow_pal_requests,
            ),
            lonelinessFocus=user.lonelinessFocus,
            isDemo=user.isDemo,
            createdAt=user.createdAt,
        )


class User(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")

    id: str = Field(default="", alias="_id")
    kind: UserKind = "real"
    username: str
    usernameLower: str = ""
    displayName: str
    email: Optional[str] = None
    passwordHash: str
    avatar: Avatar = Field(default_factory=Avatar)
    area: Area = Field(default_factory=Area)
    geo: Geo = Field(default_factory=Geo)
    needs: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    joinedForums: list[str] = Field(default_factory=list)
    contact: ContactPreferences = Field(default_factory=ContactPreferences)
    lonelinessFocus: list[LonelinessFocus] = Field(default_factory=lambda: ["youth", "elderly"])
    isDemo: bool = False
    createdAt: str = ""
    updatedAt: str = ""

    @field_validator("username", mode="before")
    @classmethod
    def strip_username(cls, v: object) -> object:
        return v.strip().lower() if isinstance(v, str) else v

    @model_validator(mode="after")
    def set_username_lower(self) -> "User":
        self.usernameLower = self.username.strip().lower()
        return self


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=40)
    displayName: str = Field(..., min_length=1, max_length=80)
    email: Optional[str] = None
    password: str = Field(..., min_length=8, max_length=200)
    area: Area = Field(default_factory=Area)
    geo: Optional[Geo] = None
    needs: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    joinedForums: list[str] = Field(default_factory=list)
    contact: ContactPreferences = Field(default_factory=ContactPreferences)
    avatar: Avatar = Field(default_factory=Avatar)
    lonelinessFocus: list[LonelinessFocus] = Field(default_factory=lambda: ["youth", "elderly"])

    @field_validator("email")
    @classmethod
    def email_lower(cls, v: Optional[str]) -> Optional[str]:
        return v.strip().lower() if isinstance(v, str) and v.strip() else None


class LoginRequest(BaseModel):
    username: str
    password: str


class OnboardingRequest(BaseModel):
    area: Area = Field(default_factory=Area)
    geo: Optional[Geo] = None
    needs: list[str] = Field(default_factory=list)
    interests: list[str] = Field(default_factory=list)
    joinedForums: list[str] = Field(default_factory=list)
    contact: ContactPreferences = Field(default_factory=ContactPreferences)
    avatar: Avatar = Field(default_factory=Avatar)
    lonelinessFocus: list[LonelinessFocus] = Field(default_factory=lambda: ["youth", "elderly"])


class UpdateUserRequest(BaseModel):
    displayName: Optional[str] = Field(default=None, min_length=1, max_length=80)
    email: Optional[str] = None
    area: Optional[Area] = None
    geo: Optional[Geo] = None
    needs: Optional[list[str]] = None
    interests: Optional[list[str]] = None
    joinedForums: Optional[list[str]] = None
    contact: Optional[ContactPreferences] = None
    avatar: Optional[Avatar] = None
    lonelinessFocus: Optional[list[LonelinessFocus]] = None


class AreaRequest(BaseModel):
    area: Area
    geo: Optional[Geo] = None


class AuthResponse(BaseModel):
    token: str
    user: PublicUser

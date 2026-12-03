import pytest
from pydantic import ValidationError

from fastapiproject.model.user import (
    Avatar,
    ContactPreferences,
    PublicUser,
    User,
)
from fastapiproject.model.forum import Forum, Post
from fastapiproject.model.pal import PalRequest


def test_public_user_never_exposes_private_fields():
    user = User(
        _id="u1",
        username="ada",
        displayName="Ada",
        email="ada@example.com",
        passwordHash="secret-hash",
        contact=ContactPreferences(mode="email_pal", shareEmail=True, sharePostal=True, postal="1 Main St"),
    )

    public = PublicUser.from_user(user).model_dump()
    dumped = public

    for private in ("passwordHash", "email", "postal", "_id", "password"):
        assert private not in dumped

    # Avatar is intentionally public.
    assert dumped["avatar"]["style"] == "custom"
    assert dumped["contact"]["mode"] == "email_pal"
    # But sharing flags on private data are not leaked in public cards.
    assert "postal" not in dumped["contact"]


def test_avatar_is_small_json():
    avatar = Avatar(
        skin="warm",
        hair="short",
        hairColor="black",
        accessory="glasses",
        expression="smile",
        background="blue",
        style="custom",
    )

    assert len(avatar.model_dump_json()) < 1000


def test_username_is_normalized():
    user = User(_id="u1", username="  Ada  ", displayName="Ada", passwordHash="x")

    assert user.username == "ada"
    assert user.usernameLower == "ada"


def test_post_body_length_is_bounded():
    with pytest.raises(ValidationError):
        Post(_id="p1", forumId="f1", authorId="u1", body="", createdAt="2024-01-01T00:00:00Z")

    with pytest.raises(ValidationError):
        Post(_id="p1", forumId="f1", authorId="u1", body="x" * 2001, createdAt="2024-01-01T00:00:00Z")


def test_forum_kinds():
    forum = Forum(_id="f1", slug="local-london", name="Local London", kind="local")

    assert forum.kind == "local"
    assert forum.memberCount == 0


def test_pal_status_defaults_pending():
    req = PalRequest(_id="r1", fromUser="u1", toUser="u2", kind="penpal")

    assert req.status == "pending"

from datetime import datetime, timedelta, timezone

import pytest
from httpx import ASGITransport, AsyncClient

from fastapiproject.auth import get_current_user, get_db
from fastapiproject.main import app
from fastapiproject.model.user import ContactPreferences, User


def _matches(doc, query):
    if "$or" in query:
        return any(_matches(doc, q) for q in query["$or"])
    return all(doc.get(k) == v for k, v in query.items())


class FakeCursor:
    def __init__(self, docs):
        self.docs = list(docs)

    async def to_list(self, length=200):
        return self.docs[:length]


class FakeCollection:
    def __init__(self, docs=None):
        self.docs = list(docs or [])
        self.indexes = []

    async def find_one(self, query):
        for d in self.docs:
            if _matches(d, query):
                return d
        return None

    def find(self, query):
        return FakeCursor([d for d in self.docs if _matches(d, query)])

    async def insert_one(self, doc):
        self.docs.append(doc)

    async def create_index(self, *args, **kwargs):
        self.indexes.append((args, kwargs))
        return kwargs.get("name")


class FakeDB:
    def __init__(self, users=None, pals=None, pal_requests=None, messages=None):
        self.collections = {
            "users": FakeCollection(users),
            "pals": FakeCollection(pals),
            "pal_requests": FakeCollection(pal_requests),
            "messages": FakeCollection(messages),
        }

    def __getitem__(self, name):
        return self.collections[name]


def _make_user(uid, mode="direct_message", allow_dm=True, allow_requests=True):
    return {
        "_id": uid,
        "username": uid,
        "usernameLower": uid,
        "displayName": uid.title(),
        "passwordHash": "hash",
        "contact": {
            "mode": mode,
            "allowForums": True,
            "allowDm": allow_dm,
            "allowPalRequests": allow_requests,
            "shareEmail": False,
            "sharePostal": False,
            "postal": "",
        },
    }


def _current_user_obj(uid="u1"):
    return User(
        _id=uid,
        username=uid,
        displayName=uid.title(),
        passwordHash="hash",
        contact=ContactPreferences(mode="direct_message", allowDm=True, allowPalRequests=True),
    )


@pytest.mark.asyncio
async def test_pal_request_blocked_when_target_disables_requests():
    db = FakeDB(
        users=[
            _make_user("u1"),
            _make_user("u2", mode="direct_message", allow_dm=True, allow_requests=False),
        ]
    )
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = lambda: _current_user_obj("u1")
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            res = await ac.post(
                "/api/pals/requests",
                json={"toUser": "u2", "kind": "direct_message", "message": "Hi"},
            )
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 403
    assert db["pal_requests"].docs == []


@pytest.mark.asyncio
async def test_direct_message_requires_accepted_pal():
    db = FakeDB(users=[_make_user("u1"), _make_user("u2")])
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = lambda: _current_user_obj("u1")
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            res = await ac.post("/api/messages/u2", json={"body": "Hello!"})
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 403


@pytest.mark.asyncio
async def test_direct_message_creates_7_day_rolling_ttl_and_excludes_expired():
    now = datetime.now(timezone.utc)
    expired_doc = {
        "_id": "m-old",
        "pairKey": "u1:u2",
        "senderId": "u2",
        "recipientId": "u1",
        "body": "Old message",
        "createdAt": (now - timedelta(days=8)).isoformat(),
        "expiresAt": now - timedelta(days=1),
    }
    db = FakeDB(
        users=[_make_user("u1"), _make_user("u2")],
        pals=[{"_id": "pal1", "userA": "u1", "userB": "u2", "kind": "direct_message"}],
        messages=[expired_doc],
    )
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = lambda: _current_user_obj("u1")
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            send_res = await ac.post("/api/messages/u2", json={"body": "Hey, want to grab coffee?"})
            list_res = await ac.get("/api/messages/u2")
    finally:
        app.dependency_overrides.clear()

    assert send_res.status_code == 201
    created = send_res.json()
    assert created["body"] == "Hey, want to grab coffee?"
    assert created["expiresAt"]

    # TTL index configured for 7-day rolling expiry
    assert any(
        kw.get("expireAfterSeconds") == 0 and args[0] == "expiresAt"
        for args, kw in db["messages"].indexes
    )

    # Expired message is filtered out; only active message returned
    assert list_res.status_code == 200
    items = list_res.json()
    assert len(items) == 1
    assert items[0]["body"] == "Hey, want to grab coffee?"


@pytest.mark.asyncio
async def test_direct_message_blocked_when_peer_turns_off_dms():
    db = FakeDB(
        users=[
            _make_user("u1"),
            _make_user("u2", mode="penpal", allow_dm=False, allow_requests=True),
        ],
        pals=[{"_id": "pal1", "userA": "u1", "userB": "u2", "kind": "penpal"}],
    )
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = lambda: _current_user_obj("u1")
    try:
        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            res = await ac.post("/api/messages/u2", json={"body": "Hello!"})
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 403

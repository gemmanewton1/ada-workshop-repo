import pytest
from httpx import ASGITransport, AsyncClient
from pymongo.errors import DuplicateKeyError

from fastapiproject.auth import get_db
from fastapiproject.main import app


def _matches(doc, query):
    if "$or" in query:
        return any(_matches(doc, q) for q in query["$or"])
    return all(doc.get(k) == v for k, v in query.items())


class FakeCollection:
    def __init__(self, docs=None, raise_on_insert=None):
        self.docs = list(docs or [])
        self.raise_on_insert = raise_on_insert
        self.inserted = []
        self.indexes = []

    async def find_one(self, query):
        for d in self.docs:
            if _matches(d, query):
                return d
        return None

    async def insert_one(self, doc):
        if self.raise_on_insert:
            raise self.raise_on_insert
        self.docs.append(doc)
        self.inserted.append(doc)

    async def create_index(self, *args, **kwargs):
        self.indexes.append((args, kwargs))
        return kwargs.get("name")


class FakeDB:
    def __init__(self, users=None, raise_on_insert=None):
        self.users = FakeCollection(users, raise_on_insert=raise_on_insert)

    def __getitem__(self, name):
        if name == "users":
            return self.users
        raise KeyError(name)


def valid_payload(username="ada", password="password123"):
    return {
        "username": username,
        "displayName": "Ada",
        "email": "ada@example.com",
        "password": password,
    }


@pytest.mark.asyncio
async def test_register_returns_201_and_no_private_fields():
    db = FakeDB()
    app.dependency_overrides[get_db] = lambda: db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            res = await ac.post("/api/auth/register", json=valid_payload(username="  Ada  "))
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 201
    body = res.json()
    assert body["token"]
    assert body["user"]["username"] == "ada"
    for private in ("passwordHash", "email", "postal", "_id"):
        assert private not in body["user"]

    inserted = db.users.inserted[0]
    assert inserted["username"] == "ada"
    assert inserted["usernameLower"] == "ada"
    assert inserted["passwordHash"] != "password123"
    assert inserted["passwordHash"].startswith("$argon2")
    # unique index attempted
    assert any(kw.get("unique") for _, kw in db.users.indexes)


@pytest.mark.asyncio
async def test_short_password_is_422_and_not_inserted():
    db = FakeDB()
    app.dependency_overrides[get_db] = lambda: db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            res = await ac.post("/api/auth/register", json=valid_payload(password="short"))
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 422
    assert db.users.inserted == []


@pytest.mark.asyncio
async def test_duplicate_username_lower_is_409():
    db = FakeDB(users=[{"_id": "x", "username": "ada", "usernameLower": "ada", "displayName": "Ada", "passwordHash": "h"}])
    app.dependency_overrides[get_db] = lambda: db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            res = await ac.post("/api/auth/register", json=valid_payload(username="ada"))
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 409
    assert db.users.inserted == []


@pytest.mark.asyncio
async def test_duplicate_username_only_is_409():
    # legacy/partial row missing usernameLower
    db = FakeDB(users=[{"_id": "x", "username": "ada", "displayName": "Ada", "passwordHash": "h"}])
    app.dependency_overrides[get_db] = lambda: db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            res = await ac.post("/api/auth/register", json=valid_payload(username="ada"))
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 409
    assert db.users.inserted == []


@pytest.mark.asyncio
async def test_duplicate_key_error_is_409_not_500():
    db = FakeDB(raise_on_insert=DuplicateKeyError("E11000 duplicate key error"))
    app.dependency_overrides[get_db] = lambda: db
    try:
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            res = await ac.post("/api/auth/register", json=valid_payload())
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 409

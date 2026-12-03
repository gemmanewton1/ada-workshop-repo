from contextlib import asynccontextmanager

import pytest
from httpx import ASGITransport, AsyncClient

from fastapiproject.auth import get_current_user, get_db
from fastapiproject.main import app
from fastapiproject.model.user import User


def _matches(doc, query):
    if "$or" in query:
        return any(_matches(doc, q) for q in query["$or"])
    for key, value in query.items():
        if isinstance(value, dict):
            if "$ne" in value and doc.get(key) == value["$ne"]:
                return False
            if "$lt" in value:
                current = doc.get(key)
                if current is None or current >= value["$lt"]:
                    return False
        elif doc.get(key) != value:
            return False
    return True


class FakeCursor:
    def __init__(self, docs):
        self.docs = list(docs)

    def sort(self, key, direction):
        self.docs.sort(key=lambda d: d.get(key, ""), reverse=direction < 0)
        return self

    def limit(self, count):
        self.docs = self.docs[:count]
        return self

    async def to_list(self, length):
        return self.docs[:length]


class FakeCollection:
    def __init__(self, docs=None):
        self.docs = list(docs or [])
        self.inserted = []
        self.updated = []

    async def find_one(self, query):
        for doc in self.docs:
            if _matches(doc, query):
                return doc
        return None

    async def insert_one(self, doc):
        self.docs.append(doc)
        self.inserted.append(doc)

    async def update_one(self, query, update):
        for doc in self.docs:
            if _matches(doc, query):
                doc.update(update.get("$set", {}))
                self.updated.append(doc)
                return

    async def update_many(self, query, update):
        for doc in self.docs:
            if _matches(doc, query):
                doc.update(update.get("$set", {}))
                self.updated.append(doc)

    def find(self, query):
        return FakeCursor([doc for doc in self.docs if _matches(doc, query)])


class FakeDB:
    def __init__(self, users=None, forums=None, posts=None):
        self._collections = {
            "users": FakeCollection(users),
            "forums": FakeCollection(forums),
            "posts": FakeCollection(posts),
        }

    def __getitem__(self, name):
        return self._collections[name]


USER = User(_id="u1", username="ada", displayName="Ada Lovelace", passwordHash="x")


def _forum(forum_id="f1"):
    return {"_id": forum_id, "slug": "reading", "name": "Reading", "kind": "topic"}


def _post(post_id="p1", forum_id="f1", parent_id="", body="Parent post"):
    return {
        "_id": post_id,
        "forumId": forum_id,
        "authorId": "u1",
        "body": body,
        "parentId": parent_id,
        "createdAt": "2026-01-01T00:00:00Z",
        "updatedAt": "2026-01-01T00:00:00Z",
        "deleted": False,
    }


def _user_doc():
    return {
        "_id": "u1",
        "username": "ada",
        "displayName": "Ada Lovelace",
        "avatar": {"skin": "warm", "hair": "short"},
    }


@asynccontextmanager
async def client_for(db, user=USER):
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[get_current_user] = lambda: user
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            yield client
    finally:
        app.dependency_overrides.clear()


@pytest.mark.asyncio
async def test_create_reply_sets_parent_and_author_identity():
    db = FakeDB(users=[_user_doc()], forums=[_forum()], posts=[_post()])

    async with client_for(db) as client:
        res = await client.post("/api/forums/f1/posts", json={"body": "A reply", "parentId": "p1"})

    assert res.status_code == 201
    body = res.json()
    assert body["parentId"] == "p1"
    assert body["body"] == "A reply"
    assert body["authorName"] == "Ada Lovelace"
    assert body["authorUsername"] == "ada"
    assert body["authorAvatar"]["skin"] == "warm"


@pytest.mark.asyncio
async def test_reply_to_a_reply_is_rejected():
    db = FakeDB(
        users=[_user_doc()],
        forums=[_forum()],
        posts=[_post(), _post("r1", parent_id="p1", body="First reply")],
    )

    async with client_for(db) as client:
        res = await client.post("/api/forums/f1/posts", json={"body": "Nested", "parentId": "r1"})

    assert res.status_code == 400
    assert "one level" in res.json()["detail"]


@pytest.mark.asyncio
async def test_reply_to_post_in_another_forum_is_rejected():
    db = FakeDB(
        users=[_user_doc()],
        forums=[_forum(), _forum("f2")],
        posts=[_post(forum_id="f2")],
    )

    async with client_for(db) as client:
        res = await client.post("/api/forums/f1/posts", json={"body": "Wrong forum", "parentId": "p1"})

    assert res.status_code == 400
    assert "in this forum" in res.json()["detail"]


@pytest.mark.asyncio
async def test_list_posts_includes_replies_with_parent_id():
    db = FakeDB(
        users=[_user_doc()],
        forums=[_forum()],
        posts=[_post(), _post("r1", parent_id="p1", body="First reply")],
    )

    async with client_for(db) as client:
        res = await client.get("/api/forums/f1/posts")

    assert res.status_code == 200
    by_id = {post["_id"]: post for post in res.json()}
    assert by_id["r1"]["parentId"] == "p1"
    assert by_id["r1"]["authorUsername"] == "ada"


@pytest.mark.asyncio
async def test_deleting_a_post_soft_deletes_its_replies():
    db = FakeDB(
        users=[_user_doc()],
        forums=[_forum()],
        posts=[_post(), _post("r1", parent_id="p1", body="First reply")],
    )

    async with client_for(db) as client:
        res = await client.delete("/api/posts/p1")

    assert res.status_code == 204
    assert db["posts"].docs[0]["deleted"] is True
    assert db["posts"].docs[1]["deleted"] is True

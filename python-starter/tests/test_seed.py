import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from seed_nearby import build_demo_forums, build_demo_users  # noqa: E402


def test_demo_users_are_safe_and_complete():
    users = build_demo_users()

    assert len(users) >= 8
    for u in users:
        assert u["isDemo"] is True
        assert u["kind"] == "demo"
        # never real email/secrets
        assert u["email"].endswith("@example.com")
        assert u["passwordHash"].startswith("$argon2")
        assert u["passwordHash"] != "demo-password-123"
        # rough geo only; no exact address
        assert "address" not in u["geo"]
        assert u["geo"]["precision"] in ("1km", "5km", "hidden")
    # youth + elderly mix
    focuses = {f for u in users for f in u["lonelinessFocus"]}
    assert "youth" in focuses and "elderly" in focuses


def test_demo_forums_exist():
    users = build_demo_users()
    forums = build_demo_forums(users)

    assert len(forums) >= 3
    kinds = {f["kind"] for f in forums}
    assert kinds <= {"local", "topic"}

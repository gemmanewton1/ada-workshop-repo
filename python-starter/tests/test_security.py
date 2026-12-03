from fastapiproject.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_password_is_hashed_not_plaintext():
    hashed = hash_password("correct horse battery staple")

    assert hashed != "correct horse battery staple"
    assert hashed.startswith("$argon2")
    assert verify_password("correct horse battery staple", hashed)
    assert not verify_password("wrong password", hashed)


def test_password_hashes_are_salted():
    a = hash_password("same-password")
    b = hash_password("same-password")

    assert a != b
    assert verify_password("same-password", a)
    assert verify_password("same-password", b)


def test_jwt_round_trip():
    token = create_access_token("user-123")

    assert decode_access_token(token) == "user-123"


def test_invalid_jwt_returns_none():
    assert decode_access_token("not-a-real-token") is None
    assert decode_access_token("") is None

import time

from app import security


def test_password_roundtrip():
    stored = security.hash_password("secret123")
    assert security.verify_password("secret123", stored)
    assert not security.verify_password("wrong", stored)
    assert not security.verify_password("x", "not-a-hash")


def test_token_roundtrip():
    token = security.create_token(7, "teacher", secret="k")
    payload = security.decode_token(token, secret="k")
    assert payload["sub"] == 7 and payload["role"] == "teacher"


def test_tampered_or_wrong_secret_rejected():
    token = security.create_token(1, "student", secret="k")
    assert security.decode_token(token, secret="other") is None
    assert security.decode_token(token[:-2] + "xx", secret="k") is None
    assert security.decode_token("garbage", secret="k") is None


def test_expired_token_rejected():
    token = security.create_token(1, "student", secret="k", ttl_hours=-1)
    assert security.decode_token(token, secret="k") is None

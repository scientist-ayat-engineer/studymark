"""Password hashing and signed tokens using only the standard library."""
import base64
import hashlib
import hmac
import json
import os
import time

from app import config

_ITERATIONS = 200_000


def hash_password(password: str) -> str:
    salt = os.urandom(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, _ITERATIONS)
    return f"{salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        salt_hex, digest_hex = stored.split("$")
        digest = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt_hex), _ITERATIONS)
        return hmac.compare_digest(digest.hex(), digest_hex)
    except ValueError:
        return False


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def _sign(body: str, secret: str) -> str:
    return _b64(hmac.new(secret.encode(), body.encode(), hashlib.sha256).digest())


def create_token(user_id: int, role: str, secret: str = None, ttl_hours: int = None) -> str:
    secret = secret or config.SECRET_KEY
    ttl = (ttl_hours if ttl_hours is not None else config.TOKEN_TTL_HOURS) * 3600
    payload = {"sub": user_id, "role": role, "exp": int(time.time()) + ttl}
    body = _b64(json.dumps(payload, separators=(",", ":")).encode())
    return f"{body}.{_sign(body, secret)}"


def decode_token(token: str, secret: str = None):
    secret = secret or config.SECRET_KEY
    try:
        body, sig = token.split(".")
        if not hmac.compare_digest(sig, _sign(body, secret)):
            return None
        payload = json.loads(_unb64(body))
        return payload if payload["exp"] >= time.time() else None
    except Exception:
        return None

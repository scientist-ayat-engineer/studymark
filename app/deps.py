from fastapi import Depends, Header, HTTPException

from app import db
from app.security import decode_token


def current_user(authorization: str = Header(default="")) -> dict:
    payload = decode_token(authorization.removeprefix("Bearer ").strip())
    user = db.get_user(payload["sub"]) if payload else None
    if not user:
        raise HTTPException(status_code=401, detail="Please log in again")
    return user


def teacher_only(user: dict = Depends(current_user)) -> dict:
    if user["role"] != "teacher":
        raise HTTPException(status_code=403, detail="Teachers only")
    return user

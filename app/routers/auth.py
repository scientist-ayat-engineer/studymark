from fastapi import APIRouter, Depends, HTTPException

from app import db
from app.deps import current_user
from app.schemas import LoginIn, SignupIn, TokenOut, UserOut
from app.security import create_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _public(user: dict) -> dict:
    return {"id": user["id"], "name": user["name"], "email": user["email"], "role": user["role"]}


@router.post("/signup", response_model=TokenOut, status_code=201)
def signup(body: SignupIn):
    if db.get_user_by_email(body.email):
        raise HTTPException(status_code=409, detail="This email is already registered")
    uid = db.create_user(body.name.strip(), body.email, hash_password(body.password), body.role)
    user = db.get_user(uid)
    return {"token": create_token(uid, user["role"]), "user": _public(user)}


@router.post("/login", response_model=TokenOut)
def login(body: LoginIn):
    user = db.get_user_by_email(body.email)
    if not user or not verify_password(body.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Wrong email or password")
    return {"token": create_token(user["id"], user["role"]), "user": _public(user)}


@router.get("/me", response_model=UserOut)
def me(user: dict = Depends(current_user)):
    return _public(user)

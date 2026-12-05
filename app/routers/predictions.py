from typing import List

from fastapi import APIRouter, Depends

from app import db
from app.deps import current_user
from app.schemas import PredictIn, PredictionOut, PredictOut
from app.services.model_service import get_service

router = APIRouter(prefix="/api", tags=["predictions"])


def _out(row: dict) -> dict:
    return {**row, "date": row["created_at"][:10]}


@router.get("/model")
def model_info():
    return get_service().meta


@router.post("/predict", response_model=PredictOut)
def predict(body: PredictIn):
    return get_service().predict(**body.model_dump())


@router.get("/predictions", response_model=List[PredictionOut])
def history(user: dict = Depends(current_user)):
    return [_out(r) for r in db.list_predictions(user["id"])]


@router.post("/predictions", response_model=PredictionOut, status_code=201)
def save_prediction(body: PredictIn, user: dict = Depends(current_user)):
    result = get_service().predict(**body.model_dump())
    row = db.add_prediction(user["id"], body.hours, body.attendance, body.sleep, body.previous, result["marks"], result["grade"])
    return _out(row)

from fastapi import APIRouter

from app.schemas import CoachIn, CoachOut
from app.services import coach

router = APIRouter(prefix="/api", tags=["coach"])


@router.post("/coach", response_model=CoachOut)
def ask(body: CoachIn):
    features = body.features.model_dump() if body.features else None
    return coach.reply(body.question, features, body.lang)

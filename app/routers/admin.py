from typing import List

from fastapi import APIRouter, Depends

from app import db
from app.deps import teacher_only
from app.schemas import StudentRow

router = APIRouter(prefix="/api/admin", tags=["teacher"])


def _status(marks: float) -> str:
    return "At risk" if marks < 50 else "Watch" if marks < 65 else "On track"


@router.get("/students", response_model=List[StudentRow])
def students(_: dict = Depends(teacher_only)):
    return [{"name": r["name"], "hours": r["hours"], "attendance": r["attendance"], "sleep": r["sleep"],
             "previous": r["previous"], "marks": r["marks"], "status": _status(r["marks"])} for r in db.class_overview()]

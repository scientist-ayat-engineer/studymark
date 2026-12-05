from typing import List

from fastapi import APIRouter, Depends, HTTPException, Response

from app import db
from app.deps import current_user
from app.schemas import GoalIn, GoalOut, GoalPatch, WeekIO

router = APIRouter(prefix="/api", tags=["planner"])


def _goal(row: dict) -> dict:
    return {"id": row["id"], "title": row["title"], "done": bool(row["done"])}


@router.get("/goals", response_model=List[GoalOut])
def list_goals(user: dict = Depends(current_user)):
    return [_goal(g) for g in db.list_goals(user["id"])]


@router.post("/goals", response_model=GoalOut, status_code=201)
def add_goal(body: GoalIn, user: dict = Depends(current_user)):
    return _goal(db.add_goal(user["id"], body.title.strip()))


@router.patch("/goals/{goal_id}")
def update_goal(goal_id: int, body: GoalPatch, user: dict = Depends(current_user)):
    if not db.set_goal_done(user["id"], goal_id, body.done):
        raise HTTPException(status_code=404, detail="Goal not found")
    return {"id": goal_id, "done": body.done}


@router.delete("/goals/{goal_id}", status_code=204)
def delete_goal(goal_id: int, user: dict = Depends(current_user)):
    if not db.delete_goal(user["id"], goal_id):
        raise HTTPException(status_code=404, detail="Goal not found")
    return Response(status_code=204)


@router.get("/week", response_model=WeekIO)
def get_week(user: dict = Depends(current_user)):
    return {"hours": db.get_week(user["id"])}


@router.put("/week", response_model=WeekIO)
def put_week(body: WeekIO, user: dict = Depends(current_user)):
    db.set_week(user["id"], body.hours)
    return body

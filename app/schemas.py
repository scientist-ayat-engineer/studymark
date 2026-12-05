from typing import Annotated, List, Literal, Optional

from pydantic import BaseModel, Field

Email = Annotated[str, Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=120)]


class PredictIn(BaseModel):
    hours: float = Field(ge=0, le=12, description="Study hours per day")
    attendance: float = Field(ge=0, le=100, description="Attendance percentage")
    sleep: float = Field(ge=0, le=12, description="Sleep hours per night")
    previous: float = Field(ge=0, le=100, description="Previous exam marks")


class Contribution(BaseModel):
    name: str
    value: float


class PredictOut(BaseModel):
    marks: float
    grade: str
    verdict: str
    contributions: List[Contribution]


class PredictionOut(BaseModel):
    id: int
    date: str
    hours: float
    attendance: float
    sleep: float
    previous: float
    marks: float
    grade: str


class SignupIn(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    email: Email
    password: str = Field(min_length=6, max_length=100)
    role: Literal["student", "teacher"] = "student"


class LoginIn(BaseModel):
    email: Email
    password: str = Field(min_length=1, max_length=100)


class UserOut(BaseModel):
    id: int
    name: str
    email: str
    role: str


class TokenOut(BaseModel):
    token: str
    user: UserOut


class GoalIn(BaseModel):
    title: str = Field(min_length=1, max_length=120)


class GoalPatch(BaseModel):
    done: bool


class GoalOut(BaseModel):
    id: int
    title: str
    done: bool


class WeekIO(BaseModel):
    hours: List[Annotated[float, Field(ge=0, le=24)]] = Field(min_length=7, max_length=7)


class StudentRow(BaseModel):
    name: str
    hours: float
    attendance: float
    sleep: float
    previous: float
    marks: float
    status: str


class CoachIn(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    features: Optional[PredictIn] = None
    lang: Literal["en", "ur"] = "en"


class CoachOut(BaseModel):
    reply: str
    source: str

from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


# --- Auth ---
class UserSignup(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "learner"


class UserLogin(BaseModel):
    email: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# --- User Response ---
class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    role: str
    xp: int
    level: int
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class UserProfile(UserOut):
    current_streak: int = 0
    longest_streak: int = 0
    points_history: list[dict] = []


class LeaderboardEntry(BaseModel):
    id: int
    full_name: str
    xp: int
    level: int
    role: str

    model_config = {"from_attributes": True}

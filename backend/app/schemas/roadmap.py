from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class RoadmapNodeCreate(BaseModel):
    title: str
    description: str = ""
    parent_id: int | None = None
    resources: dict | None = None
    order_index: int = 0


class RoadmapCreate(BaseModel):
    title: str
    description: str = ""
    nodes: list[RoadmapNodeCreate] = []


class RoadmapNodeOut(BaseModel):
    id: int
    title: str
    description: str | None = ""
    parent_id: int | None = None
    resources: dict | None = None
    order_index: int = 0
    status: str = "pending"
    children: list["RoadmapNodeOut"] = []

    model_config = {"from_attributes": True}


class RoadmapOut(BaseModel):
    id: int
    title: str
    description: str | None = ""
    created_by: int | None = None
    created_at: datetime | None = None
    node_count: int = 0
    progress_percent: float = 0.0
    is_active: bool = True

    model_config = {"from_attributes": True}


class RoadmapDetailOut(BaseModel):
    id: int
    title: str
    description: str | None = ""
    created_by: int | None = None
    created_at: datetime | None = None
    nodes: list[RoadmapNodeOut] = []
    progress_percent: float = 0.0
    is_active: bool = True

    model_config = {"from_attributes": True}



class AssignRoadmap(BaseModel):
    user_ids: list[int]


class UnassignRoadmaps(BaseModel):
    roadmap_ids: list[int]


class NodeStatusUpdate(BaseModel):
    status: str


class QuizQuestion(BaseModel):
    id: int
    question: str
    options: list[str]
    correct_option: str | None = None # Only populated internally

class QuizOut(BaseModel):
    questions: list[QuizQuestion]

class QuizSubmission(BaseModel):
    answers: dict[int, str]  # question_id -> option (A/B/C/D)

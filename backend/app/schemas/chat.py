from pydantic import BaseModel
from datetime import datetime


class ChatMessageCreate(BaseModel):
    node_id: int
    content: str


class ChatMessageOut(BaseModel):
    id: int
    user_id: int
    node_id: int
    role: str
    content: str
    created_at: datetime | None = None

    model_config = {"from_attributes": True}


class AIRoadmapGenerate(BaseModel):
    prompt: str  # e.g., "Create a roadmap for Senior Java Developer"

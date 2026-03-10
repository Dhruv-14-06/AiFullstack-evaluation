from pydantic import BaseModel
from datetime import datetime


class NodeStatusUpdate(BaseModel):
    status: str  # "pending", "in_progress", "done"


class UserProgressOut(BaseModel):
    user_id: int
    full_name: str
    email: str
    roadmap_id: int
    roadmap_title: str
    progress_percent: float
    completed_nodes: int
    total_nodes: int
    last_active: datetime | None = None
    status: str = "active"

    model_config = {"from_attributes": True}

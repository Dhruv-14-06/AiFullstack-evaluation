import enum
from datetime import datetime
from sqlalchemy import String, Integer, Enum, DateTime, ForeignKey, func, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class AssignmentStatus(str, enum.Enum):
    active = "active"
    completed = "completed"
    revoked = "revoked"


class NodeStatus(str, enum.Enum):
    pending = "pending"
    in_progress = "in_progress"
    done = "done"


class UserRoadmapAssignment(Base):
    __tablename__ = "user_roadmap_assignments"
    __table_args__ = (UniqueConstraint("user_id", "roadmap_id", name="uq_user_roadmap"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    roadmap_id: Mapped[int] = mapped_column(ForeignKey("roadmaps.id", ondelete="CASCADE"), nullable=False)
    assigned_by: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    status: Mapped[AssignmentStatus] = mapped_column(
        Enum(AssignmentStatus), default=AssignmentStatus.active, nullable=False
    )
    assigned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", foreign_keys=[user_id])
    roadmap = relationship("Roadmap")
    assigner = relationship("User", foreign_keys=[assigned_by])


class UserNodeProgress(Base):
    __tablename__ = "user_node_progress"
    __table_args__ = (UniqueConstraint("user_id", "node_id", name="uq_user_node"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    node_id: Mapped[int] = mapped_column(ForeignKey("roadmap_nodes.id", ondelete="CASCADE"), nullable=False)
    status: Mapped[NodeStatus] = mapped_column(Enum(NodeStatus), default=NodeStatus.pending, nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user = relationship("User")
    node = relationship("RoadmapNode")

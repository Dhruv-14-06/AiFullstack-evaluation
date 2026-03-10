from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.database import get_db
from app.models.user import User
from app.models.roadmap import Roadmap, RoadmapNode
from app.models.progress import UserRoadmapAssignment, UserNodeProgress, NodeStatus, AssignmentStatus
from app.schemas.chat import AIRoadmapGenerate
from app.services.auth import require_admin, require_manager_or_admin
from app.services.ai_tutor import generate_roadmap_json
from app.schemas.roadmap import UnassignRoadmaps

router = APIRouter(prefix="/api/admin", tags=["Administration"])


@router.get("/users")
async def list_users(user: User = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """List all users."""
    result = await db.execute(select(User).order_by(User.created_at))
    users = result.scalars().all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role.value,
            "xp": u.xp,
            "level": u.level,
        }
        for u in users
    ]




@router.get("/analytics")
async def get_analytics(user: User = Depends(require_manager_or_admin), db: AsyncSession = Depends(get_db)):
    """Dashboard: user progress across all assigned roadmaps."""
    result = await db.execute(select(UserRoadmapAssignment).where(
        UserRoadmapAssignment.status == AssignmentStatus.active
    ))
    assignments = result.scalars().all()

    analytics = []
    for assignment in assignments:
        # Get user
        user_result = await db.execute(select(User).where(User.id == assignment.user_id))
        assigned_user = user_result.scalar_one_or_none()
        if not assigned_user:
            continue

        # Get roadmap
        roadmap_result = await db.execute(select(Roadmap).where(Roadmap.id == assignment.roadmap_id))
        roadmap = roadmap_result.scalar_one_or_none()
        if not roadmap:
            continue

        # Count nodes and progress
        node_result = await db.execute(
            select(RoadmapNode).where(RoadmapNode.roadmap_id == roadmap.id)
        )
        nodes = node_result.scalars().all()
        total_nodes = len(nodes)

        done_count = 0
        last_active = None
        if total_nodes > 0:
            node_ids = [n.id for n in nodes]
            prog_result = await db.execute(
                select(UserNodeProgress).where(
                    UserNodeProgress.user_id == assignment.user_id,
                    UserNodeProgress.node_id.in_(node_ids),
                )
            )
            progresses = prog_result.scalars().all()
            done_count = sum(1 for p in progresses if p.status == NodeStatus.done)
            completed_dates = [p.completed_at for p in progresses if p.completed_at]
            if completed_dates:
                last_active = max(completed_dates)

        progress = (done_count / total_nodes * 100) if total_nodes > 0 else 0.0

        analytics.append({
            "user_id": assigned_user.id,
            "full_name": assigned_user.full_name,
            "email": assigned_user.email,
            "roadmap_id": roadmap.id,
            "roadmap_title": roadmap.title,
            "progress_percent": round(progress, 1),
            "completed_nodes": done_count,
            "total_nodes": total_nodes,
            "last_active": str(last_active) if last_active else None,
            "status": assignment.status.value,
        })

    return analytics




@router.post("/roadmaps/generate")
async def generate_roadmap(
    data: AIRoadmapGenerate,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """AI generates a roadmap JSON from a text prompt."""
    result = await generate_roadmap_json(data.prompt)

    if "error" in result:
        raise HTTPException(status_code=500, detail=result["error"])

    # Auto-create the roadmap if valid
    if "title" in result and "nodes" in result:
        roadmap = Roadmap(
            title=result["title"],
            description=result.get("description", ""),
            created_by=user.id,
        )
        db.add(roadmap)
        await db.flush()
        await db.refresh(roadmap)

        # Process nodes - resolve parent references
        title_to_id = {}
        for i, node_data in enumerate(result["nodes"]):
            parent_id = None
            parent_title = node_data.get("parent_title")
            if parent_title and parent_title in title_to_id:
                parent_id = title_to_id[parent_title]

            node = RoadmapNode(
                roadmap_id=roadmap.id,
                title=node_data["title"],
                description=node_data.get("description", ""),
                parent_id=parent_id,
                resources=node_data.get("resources"),
                order_index=node_data.get("order_index", i),
            )
            db.add(node)
            await db.flush()
            await db.refresh(node)
            title_to_id[node_data["title"]] = node.id

        await db.flush()
        return {
            "message": "Roadmap generated and saved",
            "roadmap_id": roadmap.id,
            "title": roadmap.title,
            "node_count": len(result["nodes"]),
        }

    return {"message": "Generated roadmap structure", "data": result}


@router.get("/users/{user_id}/roadmaps")
async def list_user_roadmaps(user_id: int, user: User = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """List all roadmaps assigned to a specific user."""
    result = await db.execute(
        select(Roadmap)
        .join(UserRoadmapAssignment, UserRoadmapAssignment.roadmap_id == Roadmap.id)
        .where(UserRoadmapAssignment.user_id == user_id, UserRoadmapAssignment.status == AssignmentStatus.active)
    )
    roadmaps = result.scalars().all()
    return [{"id": r.id, "title": r.title, "description": r.description} for r in roadmaps]


@router.post("/users/{user_id}/unassign")
async def unassign_roadmaps(
    user_id: int,
    data: UnassignRoadmaps,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Remove multiple roadmap assignments from a user."""
    if not data.roadmap_ids:
        return {"message": "No roadmaps selected"}

    await db.execute(
        delete(UserRoadmapAssignment)
        .where(
            UserRoadmapAssignment.user_id == user_id,
            UserRoadmapAssignment.roadmap_id.in_(data.roadmap_ids)
        )
    )
    
    # Also optionally clear progress for these nodes to keep DB clean, 
    # but assignments are the main thing.
    
    await db.commit()
    return {"message": f"Successfully removed {len(data.roadmap_ids)} assignment(s)"}

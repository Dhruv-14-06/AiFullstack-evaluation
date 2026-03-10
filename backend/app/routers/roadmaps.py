from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete
from app.database import get_db
from app.models.user import User
from app.models.roadmap import Roadmap, RoadmapNode
from app.models.progress import UserRoadmapAssignment, UserNodeProgress, NodeStatus, AssignmentStatus
from app.schemas.roadmap import (
    RoadmapCreate, RoadmapOut, RoadmapDetailOut, 
    RoadmapNodeOut, AssignRoadmap, QuizOut, QuizSubmission, NodeStatusUpdate
)
from app.services.auth import get_current_user, require_admin
from app.services.gamification import award_xp
from app.services.ai_tutor import generate_quiz

router = APIRouter(prefix="/api/roadmaps", tags=["Roadmaps"])

# Simple in-memory cache for quizzes (id -> correct_answers)
quiz_cache = {}


def build_tree(nodes: list, progress_map: dict) -> list[dict]:
    """Build nested tree from flat node list using O(n) algorithm."""
    node_map = {}
    roots = []

    for n in nodes:
        node_map[n.id] = {
            "id": n.id,
            "title": n.title,
            "description": n.description or "",
            "parent_id": n.parent_id,
            "resources": n.resources,
            "order_index": n.order_index,
            "status": progress_map.get(n.id, "pending"),
            "children": [],
        }

    for n in nodes:
        entry = node_map[n.id]
        if n.parent_id and n.parent_id in node_map:
            node_map[n.parent_id]["children"].append(entry)
        else:
            roots.append(entry)

    # Sort children by order_index
    def sort_children(node):
        node["children"].sort(key=lambda x: x["order_index"])
        for child in node["children"]:
            sort_children(child)

    for root in roots:
        sort_children(root)

    roots.sort(key=lambda x: x["order_index"])
    return roots


@router.get("", response_model=list[RoadmapOut])
async def list_roadmaps(
    assigned_only: bool = False,
    include_inactive: bool = False,
    user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    """List roadmaps assigned to the current user (or all for admins if assigned_only=False)."""
    if user.role.value == "admin" and not assigned_only:
        query = select(Roadmap)
        if not include_inactive:
            query = query.where(Roadmap.is_active == True)
        result = await db.execute(query)
    else:
        assigned = await db.execute(
            select(UserRoadmapAssignment.roadmap_id).where(
                UserRoadmapAssignment.user_id == user.id,
                UserRoadmapAssignment.status == AssignmentStatus.active,
            )
        )
        data = assigned.all()
        roadmap_ids = [r[0] for r in data]
        if not roadmap_ids:
            return []
        result = await db.execute(select(Roadmap).where(Roadmap.id.in_(roadmap_ids), Roadmap.is_active == True))

    roadmaps = result.scalars().all()
    output = []

    for rm in roadmaps:
        # Count nodes
        node_result = await db.execute(
            select(RoadmapNode).where(RoadmapNode.roadmap_id == rm.id)
        )
        nodes = node_result.scalars().all()
        total = len(nodes)

        # Count done nodes for current user
        if total > 0:
            done_result = await db.execute(
                select(UserNodeProgress).where(
                    UserNodeProgress.user_id == user.id,
                    UserNodeProgress.node_id.in_([n.id for n in nodes]),
                    UserNodeProgress.status == NodeStatus.done,
                )
            )
            done = len(done_result.scalars().all())
            progress = (done / total) * 100
        else:
            progress = 0.0

        output.append(RoadmapOut(
            id=rm.id,
            title=rm.title,
            description=rm.description,
            created_by=rm.created_by,
            created_at=rm.created_at,
            node_count=total,
            progress_percent=round(progress, 1),
            is_active=rm.is_active,
        ))

    return output


@router.post("", response_model=RoadmapOut)
async def create_roadmap(data: RoadmapCreate, user: User = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    """Admin creates a roadmap with nodes."""
    roadmap = Roadmap(title=data.title, description=data.description, created_by=user.id)
    db.add(roadmap)
    await db.flush()
    await db.refresh(roadmap)

    # Create nodes - handle parent references by temp_index
    node_map = {}  # index -> node_id for parent resolution
    for i, node_data in enumerate(data.nodes):
        node = RoadmapNode(
            roadmap_id=roadmap.id,
            title=node_data.title,
            description=node_data.description,
            resources=node_data.resources,
            order_index=node_data.order_index,
            parent_id=node_data.parent_id,
        )
        db.add(node)
        await db.flush()
        await db.refresh(node)
        node_map[i] = node.id

    return RoadmapOut(
        id=roadmap.id,
        title=roadmap.title,
        description=roadmap.description,
        created_by=roadmap.created_by,
        created_at=roadmap.created_at,
        node_count=len(data.nodes),
        progress_percent=0.0,
    )


@router.get("/{roadmap_id}", response_model=RoadmapDetailOut)
async def get_roadmap(roadmap_id: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Get full roadmap with nested node tree and user progress."""
    result = await db.execute(select(Roadmap).where(Roadmap.id == roadmap_id))
    roadmap = result.scalar_one_or_none()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    # Get all nodes
    node_result = await db.execute(
        select(RoadmapNode).where(RoadmapNode.roadmap_id == roadmap_id)
    )
    nodes = node_result.scalars().all()

    # Get user progress
    node_ids = [n.id for n in nodes]
    progress_map = {}
    if node_ids:
        prog_result = await db.execute(
            select(UserNodeProgress).where(
                UserNodeProgress.user_id == user.id,
                UserNodeProgress.node_id.in_(node_ids),
            )
        )
        for p in prog_result.scalars().all():
            progress_map[p.node_id] = p.status.value

    tree = build_tree(nodes, progress_map)

    # Calculate progress
    total = len(nodes)
    done = sum(1 for v in progress_map.values() if v == "done")
    progress = (done / total * 100) if total > 0 else 0.0

    return RoadmapDetailOut(
        id=roadmap.id,
        title=roadmap.title,
        description=roadmap.description,
        created_by=roadmap.created_by,
        created_at=roadmap.created_at,
        nodes=tree,
        progress_percent=round(progress, 1),
    )


@router.put("/{roadmap_id}", response_model=RoadmapDetailOut)
async def update_roadmap(
    roadmap_id: int, 
    data: RoadmapCreate, 
    user: User = Depends(require_admin), 
    db: AsyncSession = Depends(get_db)
):
    """Admin updates a roadmap completely via JSON edit."""
    result = await db.execute(select(Roadmap).where(Roadmap.id == roadmap_id))
    roadmap = result.scalar_one_or_none()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    roadmap.title = data.title
    roadmap.description = data.description

    # Delete existing nodes completely (beware: this cascades and deletes progress)
    await db.execute(delete(RoadmapNode).where(RoadmapNode.roadmap_id == roadmap_id))
    await db.flush()

    # Recreate nodes
    node_map = {}
    for i, node_data in enumerate(data.nodes):
        node = RoadmapNode(
            roadmap_id=roadmap.id,
            title=node_data.title,
            description=node_data.description,
            resources=node_data.resources,
            order_index=node_data.order_index,
            parent_id=node_data.parent_id,
        )
        db.add(node)
        await db.flush()
        await db.refresh(node)
        node_map[i] = node.id

    await db.commit()
    # To return full updated struct easily... Just rely on get_roadmap's result logic? 
    # Or just return empty nodes since the UI refetches
    return await get_roadmap(roadmap_id=roadmap_id, user=user, db=db)


@router.post("/{roadmap_id}/assign")
async def assign_roadmap(
    roadmap_id: int,
    data: AssignRoadmap,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    """Admin assigns a roadmap to one or more users."""
    result = await db.execute(select(Roadmap).where(Roadmap.id == roadmap_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Roadmap not found")

    assigned = []
    for uid in data.user_ids:
        await _assign_single_user(db, roadmap_id, uid, user.id)
        assigned.append(uid)

    await db.flush()
    return {"message": f"Roadmap assigned to {len(assigned)} user(s)", "assigned_user_ids": assigned}


@router.post("/{roadmap_id}/self-assign")
async def self_assign_roadmap(
    roadmap_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """User assigns a roadmap to themselves (e.g., from resume suggestions)."""
    result = await db.execute(select(Roadmap).where(Roadmap.id == roadmap_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Roadmap not found")

    success = await _assign_single_user(db, roadmap_id, user.id, None)
    if not success:
        raise HTTPException(status_code=400, detail="Roadmap already assigned to you")

    await db.flush()
    return {"message": "Roadmap successfully assigned to your journey"}


async def _assign_single_user(db: AsyncSession, roadmap_id: int, user_id: int, assigner_id: int | None):
    """Internal helper to assign a roadmap and unlock the first node."""
    # Check if already assigned
    existing = await db.execute(
        select(UserRoadmapAssignment).where(
            UserRoadmapAssignment.user_id == user_id,
            UserRoadmapAssignment.roadmap_id == roadmap_id,
        )
    )
    if existing.scalar_one_or_none():
        return False

    assignment = UserRoadmapAssignment(
        user_id=user_id,
        roadmap_id=roadmap_id,
        assigned_by=assigner_id,
    )
    db.add(assignment)
    
    # Unlock the first node in the roadmap
    from app.routers.roadmaps import unlock_node_recursive # Avoid circular if needed, but it's in same file
    root_nodes = await db.execute(
        select(RoadmapNode).where(
            RoadmapNode.roadmap_id == roadmap_id,
            RoadmapNode.parent_id == None
        ).order_by(RoadmapNode.order_index)
    )
    first_root = root_nodes.scalars().first()
    if first_root:
        await unlock_node_recursive(db, user_id, first_root.id)
    
    return True


@router.put("/{roadmap_id}/nodes/{node_id}/status")
async def update_node_status(
    roadmap_id: int,
    node_id: int,
    data: NodeStatusUpdate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update node progress status. Security: user must be assigned to the roadmap."""
    # Verify assignment
    assign_result = await db.execute(
        select(UserRoadmapAssignment).where(
            UserRoadmapAssignment.user_id == user.id,
            UserRoadmapAssignment.roadmap_id == roadmap_id,
            UserRoadmapAssignment.status == AssignmentStatus.active,
        )
    )
    if not assign_result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="You are not assigned to this roadmap")

    # Verify node belongs to roadmap
    node_result = await db.execute(
        select(RoadmapNode).where(RoadmapNode.id == node_id, RoadmapNode.roadmap_id == roadmap_id)
    )
    if not node_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Node not found in this roadmap")

    # Create or update progress
    prog_result = await db.execute(
        select(UserNodeProgress).where(
            UserNodeProgress.user_id == user.id,
            UserNodeProgress.node_id == node_id,
        )
    )
    progress = prog_result.scalar_one_or_none()

    # Check if node has children
    child_result = await db.execute(select(RoadmapNode.id).where(RoadmapNode.parent_id == node_id))
    has_children = len(child_result.scalars().all()) > 0
    if has_children and data.status == "done":
        raise HTTPException(status_code=400, detail="Parent nodes are completed automatically when children are done")

    was_done = False
    if progress:
        was_done = progress.status == NodeStatus.done
        progress.status = data.status
        if data.status == "done" and not was_done:
            progress.completed_at = datetime.now(timezone.utc)
    else:
        # Check if node is unlocked (exists in progress)
        # If not, it can't be updated to in_progress/done manually easily
        # but we'll allow it for now if it's the first move
        progress = UserNodeProgress(
            user_id=user.id,
            node_id=node_id,
            status=data.status,
            completed_at=datetime.now(timezone.utc) if data.status == "done" else None,
        )
        db.add(progress)

    # Award XP and handle next logical steps if done
    if data.status == "done" and not was_done:
        await award_xp(db, user.id, 50, f"Completed node: {node_id}")
        await db.flush() # Ensure status update is flushed before logic runs
        await handle_node_completion(db, user.id, roadmap_id, node_id)
        
    await db.flush()
    return {"message": "Status updated", "status": data.status}


async def handle_node_completion(db: AsyncSession, user_id: int, roadmap_id: int, node_id: int):
    """Auto-unlock next node and update parent status."""
    # 1. Update Parent Status
    curr_node_res = await db.execute(select(RoadmapNode).where(RoadmapNode.id == node_id))
    curr_node = curr_node_res.scalar_one()
    
    if curr_node.parent_id:
        # Check siblings
        siblings_res = await db.execute(select(RoadmapNode.id).where(RoadmapNode.parent_id == curr_node.parent_id))
        sibling_ids = siblings_res.scalars().all()
        
        done_siblings_res = await db.execute(
            select(UserNodeProgress).where(
                UserNodeProgress.user_id == user_id,
                UserNodeProgress.node_id.in_(sibling_ids),
                UserNodeProgress.status == NodeStatus.done
            )
        )
        if len(done_siblings_res.scalars().all()) == len(sibling_ids):
            # All siblings done, mark parent as done
            parent_prog_res = await db.execute(
                select(UserNodeProgress).where(
                    UserNodeProgress.user_id == user_id,
                    UserNodeProgress.node_id == curr_node.parent_id
                )
            )
            parent_prog = parent_prog_res.scalar_one_or_none()
            if parent_prog:
                parent_prog.status = NodeStatus.done
                parent_prog.completed_at = datetime.now(timezone.utc)
            else:
                db.add(UserNodeProgress(
                    user_id=user_id,
                    node_id=curr_node.parent_id,
                    status=NodeStatus.done,
                    completed_at=datetime.now(timezone.utc)
                ))
            
            await db.flush() # Flush before recursion/unlocking
            # Recurse for grandparent
            await handle_node_completion(db, user_id, roadmap_id, curr_node.parent_id)

    # 2. Unlock Next Node
    # Find next sibling by order_index
    next_node_res = await db.execute(
        select(RoadmapNode).where(
            RoadmapNode.roadmap_id == roadmap_id,
            RoadmapNode.parent_id == curr_node.parent_id,
            RoadmapNode.order_index > curr_node.order_index
        ).order_by(RoadmapNode.order_index)
    )
    next_node = next_node_res.scalars().first()
    
    if next_node:
        await unlock_node_recursive(db, user_id, next_node.id)

async def unlock_node_recursive(db: AsyncSession, user_id: int, node_id: int):
    """Unlock a node and its first child if it's a parent."""
    # Check if already has progress
    res = await db.execute(select(UserNodeProgress).where(UserNodeProgress.user_id == user_id, UserNodeProgress.node_id == node_id))
    if not res.scalar_one_or_none():
        db.add(UserNodeProgress(user_id=user_id, node_id=node_id, status=NodeStatus.in_progress))
        await db.flush()
        
    # If it's a parent, unlock its first child too
    child_res = await db.execute(select(RoadmapNode).where(RoadmapNode.parent_id == node_id).order_by(RoadmapNode.order_index))
    first_child = child_res.scalars().first()
    if first_child:
        await unlock_node_recursive(db, user_id, first_child.id)


@router.get("/{roadmap_id}/nodes/{node_id}/quiz", response_model=QuizOut)
async def get_node_quiz(roadmap_id: int, node_id: int, user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Generate a 3-question quiz for the node."""
    node_res = await db.execute(select(RoadmapNode).where(RoadmapNode.id == node_id))
    node = node_res.scalar_one_or_none()
    if not node: raise HTTPException(status_code=404, detail="Node not found")
    
    quiz_data = await generate_quiz(node.title, node.description)
    if not quiz_data:
        raise HTTPException(status_code=500, detail="Failed to generate quiz")
    
    # Store correct answers in cache
    # Key: user_id:node_id
    cache_key = f"{user.id}:{node_id}"
    quiz_cache[cache_key] = {q["id"]: q["correct_option"] for q in quiz_data}
    
    # Remove correct answers before sending to client
    client_questions = []
    for q in quiz_data:
        q_copy = q.copy()
        del q_copy["correct_option"]
        client_questions.append(q_copy)
        
    return {"questions": client_questions}


@router.post("/{roadmap_id}/nodes/{node_id}/quiz/submit")
async def submit_node_quiz(
    roadmap_id: int, 
    node_id: int, 
    data: QuizSubmission, 
    user: User = Depends(get_current_user), 
    db: AsyncSession = Depends(get_db)
):
    """Verify quiz answers and mark node as done if passed (>=2/3)."""
    cache_key = f"{user.id}:{node_id}"
    if cache_key not in quiz_cache:
        raise HTTPException(status_code=400, detail="Quiz not found or expired. Please generate a new one.")
    
    correct_answers = quiz_cache[cache_key]
    # Normalize correct_answers keys to strings for safe comparison
    correct_answers_str = {str(k): str(v).strip().upper() for k, v in correct_answers.items()}
    
    score = 0
    for q_id, user_ans in data.answers.items():
        correct = correct_answers_str.get(str(q_id))
        # Only take the first character of user answer (letter) in case extra text was sent
        submitted = str(user_ans).strip().upper()[:1]
        if correct and submitted == correct:
            score += 1
            
    passed = score >= 2
    if passed:
        # Mark as done
        await update_node_status(roadmap_id, node_id, NodeStatusUpdate(status="done"), user, db)
        del quiz_cache[cache_key] # Clear cache on success
        
    return {
        "score": score,
        "passed": passed,
        "message": "Quiz passed! Node marked as complete." if passed else "Quiz failed. You need at least 2 correct answers to pass."
    }


@router.delete("/{roadmap_id}")
async def toggle_roadmap_active(
    roadmap_id: int,
    user: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db)
):
    """Soft delete (archive) or restore a roadmap."""
    result = await db.execute(select(Roadmap).where(Roadmap.id == roadmap_id))
    roadmap = result.scalar_one_or_none()
    
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")
    
    # NEW: Prevent deactivation if users are currently assigned
    if roadmap.is_active: # User is trying to deactivate
        assigned_check = await db.execute(
            select(UserRoadmapAssignment).where(
                UserRoadmapAssignment.roadmap_id == roadmap_id,
                UserRoadmapAssignment.status == AssignmentStatus.active
            ).limit(1)
        )
        if assigned_check.scalar_one_or_none():
            raise HTTPException(
                status_code=400, 
                detail="Cannot deactivate. This roadmap has active learners. Unassign them first."
            )

    # Toggle active state
    roadmap.is_active = not roadmap.is_active
    await db.commit()
    
    status = "activated" if roadmap.is_active else "deactivated"
    return {"message": f"Roadmap {status} successfully", "is_active": roadmap.is_active}





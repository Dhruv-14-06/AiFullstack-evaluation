from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User, UserPoints
from app.schemas.user import UserProfile, LeaderboardEntry
from app.services.auth import get_current_user
from app.services.resume_parser import extract_text_from_file
from app.services.ai_tutor import extract_skills_from_resume
from app.models.roadmap import Roadmap, RoadmapNode
from app.models.progress import UserRoadmapAssignment

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/profile", response_model=UserProfile)
async def get_profile(user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    # Get streak info
    current_streak = 0
    longest_streak = 0
    if user.streak:
        current_streak = user.streak.current_streak
        longest_streak = user.streak.longest_streak

    # Get points history
    result = await db.execute(
        select(UserPoints).where(UserPoints.user_id == user.id).order_by(desc(UserPoints.created_at)).limit(20)
    )
    points_list = result.scalars().all()
    history = [{"points": p.points, "reason": p.reason, "created_at": str(p.created_at)} for p in points_list]

    return UserProfile(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role=user.role.value,
        xp=user.xp,
        level=user.level,
        created_at=user.created_at,
        current_streak=current_streak,
        longest_streak=longest_streak,
        points_history=history,
    )


@router.get("/leaderboard", response_model=list[LeaderboardEntry])
async def get_leaderboard(db: AsyncSession = Depends(get_db)):
    from app.models.user import UserRole
    result = await db.execute(
        select(User)
        .where(User.role == UserRole.learner)
        .order_by(desc(User.xp))
        .limit(20)
    )
    users = result.scalars().all()
    return [
        LeaderboardEntry(
            id=u.id, full_name=u.full_name, xp=u.xp, level=u.level, role=u.role.value
        )
        for u in users
    ]


@router.post("/resume")
async def upload_resume(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Upload resume, extract skills, suggest matching roadmaps."""
    if user.role.value != "learner":
        raise HTTPException(status_code=403, detail="Resume parsing is only available for learners.")
    try:
        text = await extract_text_from_file(file)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    skills = await extract_skills_from_resume(text)

    # Persist skills to the user record
    user.extracted_skills = skills
    await db.commit()
    await db.refresh(user)

    return await _build_suggestions(user, db)


async def _build_suggestions(user: User, db: AsyncSession) -> dict:
    """Shared logic: build roadmap suggestions from user's stored skills, excluding already-assigned roadmaps."""
    skills = user.extracted_skills or []
    suggestions = []
    if skills:
        # Get IDs of roadmaps already assigned to this user
        assigned_result = await db.execute(
            select(UserRoadmapAssignment.roadmap_id).where(
                UserRoadmapAssignment.user_id == user.id
            )
        )
        assigned_ids = set(assigned_result.scalars().all())

        result = await db.execute(select(Roadmap))
        roadmaps = result.scalars().all()
        for roadmap in roadmaps:
            # Skip roadmaps the user already has
            if roadmap.id in assigned_ids:
                continue
            node_result = await db.execute(
                select(RoadmapNode).where(RoadmapNode.roadmap_id == roadmap.id)
            )
            nodes = node_result.scalars().all()
            node_titles = [n.title.lower() for n in nodes]
            matching = [s for s in skills if s.lower() in " ".join(node_titles)]
            if matching:
                suggestions.append({
                    "roadmap_id": roadmap.id,
                    "roadmap_title": roadmap.title,
                    "matching_skills": matching,
                    "match_score": len(matching),
                })
        suggestions.sort(key=lambda x: x["match_score"], reverse=True)
    return {"extracted_skills": skills, "suggested_roadmaps": suggestions}


@router.get("/resume-skills")
async def get_resume_skills(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Retrieve previously extracted skills + roadmap suggestions (no re-upload needed)."""
    if user.role.value != "learner":
        raise HTTPException(status_code=403, detail="Only learners have resume skills.")
    return await _build_suggestions(user, db)

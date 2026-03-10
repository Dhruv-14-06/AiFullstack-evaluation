from datetime import date, datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.user import User, UserPoints, UserStreak


async def award_xp(db: AsyncSession, user_id: int, points: int, reason: str) -> User:
    """Award XP to a user, log the event, and recalculate level."""
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or user.role.value != "learner":
        return user

    # Log points event
    point_record = UserPoints(user_id=user_id, points=points, reason=reason)
    db.add(point_record)

    # Update user XP and level
    user.xp += points
    user.level = user.xp // 500 + 1

    await db.flush()
    return user


async def check_streak(db: AsyncSession, user_id: int) -> dict:
    """Check and update login streak. Awards bonus XP for 7-day streak."""
    today = date.today()

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if not user or user.role.value != "learner":
        return {"current_streak": 0, "bonus_awarded": False}

    result = await db.execute(select(UserStreak).where(UserStreak.user_id == user_id))
    streak = result.scalar_one_or_none()

    if not streak:
        streak = UserStreak(user_id=user_id, current_streak=1, longest_streak=1, last_active_date=today)
        db.add(streak)
        await db.flush()
        return {"current_streak": 1, "bonus_awarded": False}

    if streak.last_active_date == today:
        return {"current_streak": streak.current_streak, "bonus_awarded": False}

    bonus_awarded = False
    yesterday = date.fromordinal(today.toordinal() - 1)

    if streak.last_active_date == yesterday:
        streak.current_streak += 1
    else:
        streak.current_streak = 1

    if streak.current_streak > streak.longest_streak:
        streak.longest_streak = streak.current_streak

    streak.last_active_date = today

    # 7-day streak bonus
    if streak.current_streak > 0 and streak.current_streak % 7 == 0:
        await award_xp(db, user_id, 100, f"7-day streak bonus (day {streak.current_streak})")
        bonus_awarded = True

    await db.flush()
    return {"current_streak": streak.current_streak, "bonus_awarded": bonus_awarded}


async def has_received_daily_xp(db: AsyncSession, user_id: int) -> bool:
    """Check if the user has already received 'Daily login' XP today."""
    today_start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    
    result = await db.execute(
        select(UserPoints).where(
            UserPoints.user_id == user_id,
            UserPoints.reason == "Daily login",
            UserPoints.created_at >= today_start
        )
    )
    return result.scalar_one_or_none() is not None

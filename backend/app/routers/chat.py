from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, desc
from app.database import get_db
from app.models.user import User
from app.models.roadmap import RoadmapNode
from app.models.chat import ChatMessage
from app.schemas.chat import ChatMessageCreate, ChatMessageOut
from app.services.auth import get_current_user
from app.services.ai_tutor import chat_with_tutor

router = APIRouter(prefix="/api/chat", tags=["AI Tutor Chat"])


@router.post("", response_model=ChatMessageOut)
async def send_message(
    data: ChatMessageCreate,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Send a message to the AI tutor (context-aware by node)."""
    # Get node context
    result = await db.execute(select(RoadmapNode).where(RoadmapNode.id == data.node_id))
    node = result.scalar_one_or_none()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")

    # Save user message
    user_msg = ChatMessage(
        user_id=user.id,
        node_id=data.node_id,
        role="user",
        content=data.content,
    )
    db.add(user_msg)
    await db.flush()

    # Get chat history for context
    history_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.user_id == user.id, ChatMessage.node_id == data.node_id)
        .order_by(ChatMessage.created_at)
    )
    history = history_result.scalars().all()
    chat_history = [{"role": m.role, "content": m.content} for m in history]

    # Get AI response
    ai_response = await chat_with_tutor(
        node_title=node.title,
        node_description=node.description or "",
        chat_history=chat_history,
        user_message=data.content,
    )

    # Save AI response
    ai_msg = ChatMessage(
        user_id=user.id,
        node_id=data.node_id,
        role="assistant",
        content=ai_response,
    )
    db.add(ai_msg)
    await db.flush()
    await db.refresh(ai_msg)

    return ChatMessageOut(
        id=ai_msg.id,
        user_id=user.id,
        node_id=data.node_id,
        role="assistant",
        content=ai_response,
        created_at=ai_msg.created_at,
    )


@router.get("/history/{node_id}", response_model=list[ChatMessageOut])
async def get_chat_history(
    node_id: int,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Get chat history for a specific node."""
    result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.user_id == user.id, ChatMessage.node_id == node_id)
        .order_by(ChatMessage.created_at)
    )
    messages = result.scalars().all()
    return [
        ChatMessageOut(
            id=m.id,
            user_id=m.user_id,
            node_id=m.node_id,
            role=m.role,
            content=m.content,
            created_at=m.created_at,
        )
        for m in messages
    ]

import json
import asyncio
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sse_starlette.sse import EventSourceResponse

from app.db.database import get_db
from app.core.deps import get_current_user
from app.models.user import User
from app.models.conversation import Conversation
from app.models.message import Message
from app.schemas.message import SendMessageRequest, MessageOut
from app.services.deepseek_adapter import stream_chat

router = APIRouter(tags=["messages"])


@router.get("/conversations/{conv_id}/messages", response_model=list[MessageOut])
async def list_messages(
    conv_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _verify_conversation(conv_id, user.id, db)
    result = await db.execute(
        select(Message)
        .where(Message.conversation_id == conv_id)
        .order_by(Message.created_at.asc())
    )
    return [MessageOut.from_orm_model(m) for m in result.scalars().all()]


@router.post("/conversations/{conv_id}/messages")
async def send_message(
    conv_id: str,
    req: SendMessageRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    conv = await _verify_conversation(conv_id, user.id, db)

    # Save user message
    user_msg = Message(conversation_id=conv_id, role="user", content=req.content)
    db.add(user_msg)
    await db.commit()
    await db.refresh(user_msg)

    # Update conversation title from first user message
    msg_count_result = await db.execute(
        select(Message).where(Message.conversation_id == conv_id, Message.role == "user")
    )
    if len(msg_count_result.scalars().all()) == 1:
        conv.title = req.content[:50]
        await db.commit()

    # Build messages for LLM
    history = await db.execute(
        select(Message)
        .where(Message.conversation_id == conv_id)
        .order_by(Message.created_at.asc())
    )
    llm_messages = []
    for m in history.scalars().all():
        if m.role in ("user", "assistant"):
            llm_messages.append({"role": m.role, "content": m.content})

    if req.stream:
        return EventSourceResponse(
            _stream_response(conv_id, llm_messages, req.thinking, db),
            media_type="text/event-stream",
        )
    else:
        return await _non_stream_response(conv_id, llm_messages, req.thinking, db)


async def _stream_response(conv_id: str, llm_messages: list[dict], thinking_enabled: bool, db: AsyncSession):
    """Generator that yields SSE events from DeepSeek streaming."""
    reasoning_content = ""
    content = ""
    usage = None

    loop = asyncio.get_event_loop()

    def _sync_generator():
        return list(stream_chat(llm_messages, thinking_enabled=thinking_enabled))

    chunks = await loop.run_in_executor(None, _sync_generator)

    for chunk in chunks:
        if chunk["type"] == "thinking":
            reasoning_content += chunk["delta"]
            yield {"data": json.dumps({"type": "thinking", "delta": chunk["delta"]}, ensure_ascii=False)}
        elif chunk["type"] == "content":
            content += chunk["delta"]
            yield {"data": json.dumps({"type": "content", "delta": chunk["delta"]}, ensure_ascii=False)}
        elif chunk["type"] == "done":
            usage = chunk.get("usage")

    # Save assistant message to DB
    assistant_msg = Message(
        conversation_id=conv_id,
        role="assistant",
        content=content,
        thinking=reasoning_content if reasoning_content else None,
        token_count=usage.get("completion_tokens") if usage else None,
    )
    db.add(assistant_msg)

    # Update conversation updated_at
    result = await db.execute(select(Conversation).where(Conversation.id == conv_id))
    conv = result.scalar_one_or_none()
    if conv:
        conv.updated_at = datetime.now(timezone.utc)

    await db.commit()

    yield {"data": json.dumps({"type": "done", "usage": usage, "messageId": assistant_msg.id}, ensure_ascii=False)}


async def _non_stream_response(conv_id: str, llm_messages: list[dict], thinking_enabled: bool, db: AsyncSession):
    """Non-streaming: collect full response then return JSON."""
    loop = asyncio.get_event_loop()

    def _sync_call():
        return list(stream_chat(llm_messages, thinking_enabled=thinking_enabled))

    chunks = await loop.run_in_executor(None, _sync_call)

    reasoning_content = ""
    content = ""
    usage = None

    for chunk in chunks:
        if chunk["type"] == "thinking":
            reasoning_content += chunk["delta"]
        elif chunk["type"] == "content":
            content += chunk["delta"]
        elif chunk["type"] == "done":
            usage = chunk.get("usage")

    assistant_msg = Message(
        conversation_id=conv_id,
        role="assistant",
        content=content,
        thinking=reasoning_content if reasoning_content else None,
        token_count=usage.get("completion_tokens") if usage else None,
    )
    db.add(assistant_msg)

    result = await db.execute(select(Conversation).where(Conversation.id == conv_id))
    conv = result.scalar_one_or_none()
    if conv:
        conv.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(assistant_msg)

    return MessageOut.from_orm_model(assistant_msg)


async def _verify_conversation(conv_id: str, user_id: str, db: AsyncSession) -> Conversation:
    result = await db.execute(
        select(Conversation).where(Conversation.id == conv_id, Conversation.user_id == user_id)
    )
    conv = result.scalar_one_or_none()
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="会话不存在")
    return conv

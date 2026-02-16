from pydantic import BaseModel
from datetime import datetime


class SendMessageRequest(BaseModel):
    content: str
    stream: bool = True
    thinking: bool = False  # whether to enable thinking mode


class MessageOut(BaseModel):
    id: str
    conversationId: str
    role: str
    content: str
    thinking: str | None = None
    createdAt: datetime

    @classmethod
    def from_orm_model(cls, obj):
        return cls(
            id=obj.id,
            conversationId=obj.conversation_id,
            role=obj.role,
            content=obj.content,
            thinking=obj.thinking,
            createdAt=obj.created_at,
        )

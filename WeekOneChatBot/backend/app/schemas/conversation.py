from pydantic import BaseModel
from datetime import datetime


class ConversationCreate(BaseModel):
    title: str = "新对话"


class ConversationUpdate(BaseModel):
    title: str


class ConversationOut(BaseModel):
    id: str
    title: str
    createdAt: datetime
    updatedAt: datetime

    @classmethod
    def from_orm_model(cls, obj):
        return cls(
            id=obj.id,
            title=obj.title,
            createdAt=obj.created_at,
            updatedAt=obj.updated_at,
        )

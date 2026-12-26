from datetime import datetime, timezone

from sqlmodel import JSON, Column, Field, SQLModel

EMOTIONS = ("happy", "sad", "angry", "fear", "surprise", "disgust", "neutral")


def now() -> datetime:
    return datetime.now(timezone.utc)


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    username: str = Field(index=True, unique=True, max_length=40)
    password_hash: str
    is_admin: bool = False
    created_at: datetime = Field(default_factory=now)


class EmotionRecord(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    emotion: str
    confidence: float
    scores: dict = Field(sa_column=Column(JSON))
    created_at: datetime = Field(default_factory=now, index=True)


class Recommendation(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    emotion: str = Field(index=True)
    kind: str  # "music" | "video" | "activity"
    title: str = Field(max_length=120)
    detail: str = Field(default="", max_length=300)
    url: str = Field(default="", max_length=500)

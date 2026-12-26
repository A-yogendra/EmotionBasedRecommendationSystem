from collections import Counter
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel
from sqlmodel import Session, col, select

from ..config import MAX_UPLOAD_BYTES
from ..db import get_session
from ..emotion import Analyzer, NoFaceError, get_analyzer
from ..models import EMOTIONS, EmotionRecord, Recommendation, User
from ..security import current_user

router = APIRouter(prefix="/api", tags=["emotions"])

ALLOWED = {"image/jpeg", "image/png", "image/webp"}


class RecommendationOut(BaseModel):
    id: int
    emotion: str
    kind: str
    title: str
    detail: str
    url: str


class AnalysisOut(BaseModel):
    id: int
    emotion: str
    confidence: float
    scores: dict[str, float]
    face: dict[str, int] | None
    created_at: datetime
    recommendations: list[RecommendationOut]


class HistoryItem(BaseModel):
    id: int
    emotion: str
    confidence: float
    created_at: datetime


class HistoryOut(BaseModel):
    items: list[HistoryItem]
    counts: dict[str, int]


def recs_for(session: Session, emotion: str) -> list[RecommendationOut]:
    rows = session.exec(select(Recommendation).where(Recommendation.emotion == emotion).order_by(Recommendation.id)).all()
    return [RecommendationOut(**r.model_dump()) for r in rows]


@router.post("/emotions/analyze", response_model=AnalysisOut)
async def analyze(
    image: UploadFile = File(...),
    user: User = Depends(current_user),
    session: Session = Depends(get_session),
    analyzer: Analyzer = Depends(get_analyzer),
) -> AnalysisOut:
    if image.content_type not in ALLOWED:
        raise HTTPException(status.HTTP_415_UNSUPPORTED_MEDIA_TYPE, "Send a JPEG, PNG or WebP image.")
    data = await image.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, "Images must be 5 MB or smaller.")
    try:
        result = await run_in_threadpool(analyzer.analyze, data)
    except NoFaceError as e:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_ENTITY, str(e))
    except ValueError as e:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, str(e))

    record = EmotionRecord(user_id=user.id, emotion=result.emotion, confidence=result.confidence, scores=result.scores)
    session.add(record)
    session.commit()
    session.refresh(record)
    return AnalysisOut(
        id=record.id,
        emotion=result.emotion,
        confidence=result.confidence,
        scores=result.scores,
        face=result.face,
        created_at=record.created_at,
        recommendations=recs_for(session, result.emotion),
    )


@router.get("/emotions/history", response_model=HistoryOut)
def history(limit: int = 30, user: User = Depends(current_user), session: Session = Depends(get_session)) -> HistoryOut:
    rows = session.exec(
        select(EmotionRecord).where(EmotionRecord.user_id == user.id).order_by(col(EmotionRecord.created_at).desc()).limit(min(limit, 200))
    ).all()
    all_emotions = session.exec(select(EmotionRecord.emotion).where(EmotionRecord.user_id == user.id)).all()
    c = Counter(all_emotions)
    return HistoryOut(
        items=[HistoryItem(id=r.id, emotion=r.emotion, confidence=r.confidence, created_at=r.created_at) for r in rows],
        counts={e: c.get(e, 0) for e in EMOTIONS},
    )


@router.get("/recommendations/{emotion}", response_model=list[RecommendationOut])
def recommendations(emotion: str, _: User = Depends(current_user), session: Session = Depends(get_session)):
    if emotion not in EMOTIONS:
        raise HTTPException(404, "Unknown emotion.")
    return recs_for(session, emotion)

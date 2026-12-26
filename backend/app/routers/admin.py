from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, HttpUrl
from sqlmodel import Session, func, select

from ..db import get_session
from ..models import EMOTIONS, EmotionRecord, Recommendation, User
from ..security import admin_user
from .emotions import RecommendationOut

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(admin_user)])


class RecommendationIn(BaseModel):
    emotion: Literal["happy", "sad", "angry", "fear", "surprise", "disgust", "neutral"]
    kind: Literal["music", "video", "activity"]
    title: str = Field(min_length=1, max_length=120)
    detail: str = Field(default="", max_length=300)
    url: HttpUrl | Literal[""] = ""


@router.get("/stats")
def stats(session: Session = Depends(get_session)) -> dict:
    by_emotion = dict(session.exec(select(EmotionRecord.emotion, func.count()).group_by(EmotionRecord.emotion)).all())
    return {
        "users": session.exec(select(func.count()).select_from(User)).one(),
        "analyses": session.exec(select(func.count()).select_from(EmotionRecord)).one(),
        "by_emotion": {e: by_emotion.get(e, 0) for e in EMOTIONS},
    }


@router.get("/recommendations", response_model=list[RecommendationOut])
def list_all(session: Session = Depends(get_session)):
    return session.exec(select(Recommendation).order_by(Recommendation.emotion, Recommendation.id)).all()


@router.post("/recommendations", response_model=RecommendationOut, status_code=201)
def create(body: RecommendationIn, session: Session = Depends(get_session)):
    r = Recommendation(**body.model_dump(mode="json"))
    session.add(r)
    session.commit()
    session.refresh(r)
    return r


@router.put("/recommendations/{rec_id}", response_model=RecommendationOut)
def update(rec_id: int, body: RecommendationIn, session: Session = Depends(get_session)):
    r = session.get(Recommendation, rec_id)
    if not r:
        raise HTTPException(404, "Not found.")
    for k, v in body.model_dump(mode="json").items():
        setattr(r, k, v)
    session.commit()
    session.refresh(r)
    return r


@router.delete("/recommendations/{rec_id}", status_code=204)
def delete(rec_id: int, session: Session = Depends(get_session)) -> None:
    r = session.get(Recommendation, rec_id)
    if not r:
        raise HTTPException(404, "Not found.")
    session.delete(r)
    session.commit()

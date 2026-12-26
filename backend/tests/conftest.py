import io
import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ["DATABASE_URL"] = "sqlite://"  # in-memory
os.environ["SECRET_KEY"] = "test-secret"

from fastapi.testclient import TestClient  # noqa: E402
from PIL import Image  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402
from sqlmodel import Session, SQLModel, create_engine  # noqa: E402

from app import db as dbmod  # noqa: E402
from app.emotion import EmotionResult, NoFaceError, decode_image, get_analyzer  # noqa: E402
from app.main import app  # noqa: E402
from app.models import User  # noqa: E402
from app.seed import seed_recommendations  # noqa: E402
from app.security import hash_password  # noqa: E402


class FakeAnalyzer:
    """Returns 'happy' for any image whose top-left pixel is bright, otherwise reports no face."""

    def analyze(self, image: bytes) -> EmotionResult:
        frame = decode_image(image)  # same decoding (and errors) as the real analyzer
        if frame[0, 0].mean() < 50:
            raise NoFaceError("No face found.")
        scores = {"happy": 0.9, "sad": 0.02, "angry": 0.02, "fear": 0.01, "surprise": 0.03, "disgust": 0.01, "neutral": 0.01}
        return EmotionResult("happy", 0.9, scores, {"x": 10, "y": 12, "w": 40, "h": 48})


@pytest.fixture()
def engine():
    e = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    SQLModel.metadata.create_all(e)
    with Session(e) as s:
        seed_recommendations(s)
    return e


@pytest.fixture()
def client(engine):
    def session_override():
        with Session(engine) as s:
            yield s

    app.dependency_overrides[dbmod.get_session] = session_override
    app.dependency_overrides[get_analyzer] = lambda: FakeAnalyzer()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_token(client, engine):
    with Session(engine) as s:
        s.add(User(username="admin", password_hash=hash_password("admin-pass-1"), is_admin=True))
        s.commit()
    return client.post("/api/auth/login", json={"username": "admin", "password": "admin-pass-1"}).json()["token"]


def png(brightness: int) -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (64, 64), (brightness,) * 3).save(buf, "PNG")
    return buf.getvalue()

import contextlib
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlmodel import Session

from .config import CORS_ORIGINS
from .db import engine, init_db
from .routers import admin, auth, emotions
from .seed import seed_recommendations

STATIC_DIR = Path(os.getenv("STATIC_DIR", Path(__file__).resolve().parents[1] / "static"))


@contextlib.asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    with Session(engine) as s:
        seed_recommendations(s)
    yield


app = FastAPI(title="Emotion-Based Recommendations", version="2.0.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])
app.include_router(auth.router)
app.include_router(emotions.router)
app.include_router(admin.router)


@app.get("/api/health")
def health() -> dict:
    return {"ok": True}


if STATIC_DIR.exists():
    app.mount("/assets", StaticFiles(directory=STATIC_DIR / "assets"), name="assets")

    @app.get("/{path:path}", include_in_schema=False)
    def spa(path: str) -> FileResponse:
        f = STATIC_DIR / path
        return FileResponse(f if path and f.is_file() else STATIC_DIR / "index.html")

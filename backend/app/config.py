import logging
import os
import secrets

log = logging.getLogger("emotion")

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./emotion.db")
TOKEN_TTL_HOURS = int(os.getenv("TOKEN_TTL_HOURS", "168"))
MAX_UPLOAD_BYTES = 5 * 1024 * 1024
CORS_ORIGINS = [o for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o]

SECRET_KEY = os.getenv("SECRET_KEY") or ""
if not SECRET_KEY:
    SECRET_KEY = secrets.token_urlsafe(48)
    log.warning("SECRET_KEY is not set; using a random key. Sessions will not survive a restart.")

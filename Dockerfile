FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build -- --outDir /web/dist

FROM python:3.11-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 STATIC_DIR=/app/static DATABASE_URL=sqlite:////data/emotion.db \
    DEEPFACE_HOME=/app/.deepface
RUN apt-get update && apt-get install -y --no-install-recommends libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
COPY backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ ./
COPY --from=web /web/dist ./static
RUN useradd --create-home app && mkdir -p /data /app/.deepface && chown -R app /app /data
USER app
# Download the emotion model at build time so the first request is fast.
RUN python -c "from deepface import DeepFace; import numpy as np; DeepFace.analyze(np.zeros((48,48,3),dtype='uint8'), actions=['emotion'], enforce_detection=False, silent=True)" || true
EXPOSE 8000
VOLUME ["/data"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

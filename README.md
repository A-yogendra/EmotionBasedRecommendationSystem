<div align="center">

# MoodMatch: emotion-based recommendations

**Take a photo, and a deep-learning model reads your facial expression, then suggests music, videos and small things to try for that mood.**

[![CI](https://github.com/A-yogendra/EmotionBasedRecommendationSystem/actions/workflows/ci.yml/badge.svg)](https://github.com/A-yogendra/EmotionBasedRecommendationSystem/actions/workflows/ci.yml)
![Python](https://img.shields.io/badge/Python-FastAPI-009688?logo=fastapi&logoColor=white)
![DeepFace](https://img.shields.io/badge/DeepFace-TensorFlow-FF6F00?logo=tensorflow&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-38BDF8?logo=tailwindcss&logoColor=white)

<img src="docs/result.png" alt="A smiling face detected with a box labelled Happy 100%, emotion scores, music, video and activity suggestions, and a mood history" width="880">

<sub>Photo: “Smiling woman pink shirt”, Wikimedia Commons, CC0.</sub>

</div>

## How it works

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as FastAPI
    participant D as DeepFace (TensorFlow)
    participant S as SQLite
    B->>B: Camera preview (video stays on the device)
    B->>A: POST /api/emotions/analyze (one JPEG frame, JWT)
    A->>D: detect face, classify 7 emotions
    D-->>A: scores + face box
    A->>S: save reading to the user's history
    A-->>B: emotion, scores, face box, recommendations
    B->>B: draw the box on the photo, show picks
```

- **Capture in the browser.** The camera runs with `getUserMedia`; only the still frame you capture is uploaded. You can also upload a photo.
- **Emotion recognition with DeepFace.** Faces are located with OpenCV, and the emotion model scores *happy, sad, angry, fear, surprise, disgust* and *neutral*. When several faces are present, the largest (closest) one is used, and a clear message comes back when no face is found.
- **Recommendations** grouped as *Listen*, *Watch* and *Try* for each emotion, editable by admins.
- **Mood history** per user: recent readings and the overall mix.
- **Accounts done properly**: bcrypt-hashed passwords, signed JWTs, history visible only to its owner, and admin-only routes.
- **Admin page**: usage stats and full create / edit / delete for recommendations.

## Run it

### Docker

```bash
cp .env.example .env        # set SECRET_KEY to a long random string
docker compose up --build   # http://localhost:8000
```

### Locally

```bash
# backend (Python 3.10–3.12 recommended for TensorFlow)
cd backend
python -m venv .venv && source .venv/bin/activate     # Windows: .venv\Scripts\activate
pip install -r requirements.txt
export SECRET_KEY=change-me                            # Windows: set SECRET_KEY=change-me
uvicorn app.main:app --reload --port 8000

# frontend (second terminal)
cd frontend
npm install
npm run dev                                            # http://localhost:5173
```

The first analysis downloads the emotion model (about 6 MB) and loads TensorFlow, so it takes a few seconds; later ones are quick.

To make yourself an admin after registering:

```bash
cd backend && python make_admin.py <your-username>
```

### Tests

```bash
cd backend
pip install -r requirements-dev.txt   # no TensorFlow needed
pytest -q
```

The tests swap DeepFace for a small fake analyzer, so they run in seconds and in CI. They cover password hashing, login, token checks, analysis and history, the no-face and bad-file paths, privacy between users, and admin permissions.

## API

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/register` | none | Create an account, returns a token |
| `POST` | `/api/auth/login` | none | Sign in, returns a token |
| `GET` | `/api/auth/me` | user | Current user |
| `POST` | `/api/emotions/analyze` | user | Multipart `image` (JPEG/PNG/WebP, max 5 MB) |
| `GET` | `/api/emotions/history` | user | Recent readings and counts |
| `GET` | `/api/recommendations/{emotion}` | user | Picks for one emotion |
| `GET` | `/api/admin/stats` | admin | Users, readings, mix |
| `GET/POST/PUT/DELETE` | `/api/admin/recommendations` | admin | Manage recommendations |

Interactive docs at `/docs`.

## Project layout

```
backend/
├── app/
│   ├── main.py          FastAPI app, startup, serves the built frontend
│   ├── emotion.py       DeepFace analyzer (lazy-loaded, swappable)
│   ├── security.py      bcrypt + JWT
│   ├── models.py        SQLModel tables
│   ├── seed.py          starter recommendations
│   └── routers/         auth, emotions, admin
├── make_admin.py
└── tests/
frontend/                React + TypeScript + Tailwind CSS (Vite)
```

> This is a portfolio project, not a medical or mental-health tool. Facial expressions are an imperfect signal of how someone actually feels.

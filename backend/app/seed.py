"""Starter recommendations per emotion. Admins can edit them from the dashboard.

Links are YouTube searches rather than specific videos, so they never go dead."""

from urllib.parse import quote_plus

from sqlmodel import Session, select

from .models import Recommendation


def yt(q: str) -> str:
    return f"https://www.youtube.com/results?search_query={quote_plus(q)}"


STARTER: dict[str, list[tuple[str, str, str, str]]] = {
    # kind, title, detail, url
    "happy": [
        ("music", "Feel-good hits", "Upbeat songs to keep the mood going", yt("feel good songs playlist")),
        ("music", "Telugu dance numbers", "High-energy Tollywood tracks", yt("telugu dance songs playlist")),
        ("video", "Stand-up comedy", "Keep laughing", yt("clean stand up comedy")),
        ("activity", "Share it", "Message a friend about something good that happened today.", ""),
        ("activity", "Start the hard task", "Good moods are great for tackling the thing you have been putting off.", ""),
    ],
    "sad": [
        ("music", "Gentle acoustic", "Soft songs that sit with you", yt("calm acoustic songs playlist")),
        ("music", "Melody songs", "Soothing Telugu and Hindi melodies", yt("telugu melody songs playlist")),
        ("video", "Guided self-compassion", "A short calming practice", yt("self compassion guided meditation 10 minutes")),
        ("activity", "Step outside", "A ten-minute walk in daylight helps more than it sounds.", ""),
        ("activity", "Talk to someone", "Call a person you trust. You do not have to explain everything.", ""),
    ],
    "angry": [
        ("music", "Calm instrumentals", "Lo-fi beats to slow things down", yt("lofi beats to relax")),
        ("music", "Workout energy", "Burn it off instead", yt("workout motivation music")),
        ("video", "Box breathing", "Four counts in, hold, out, hold", yt("box breathing exercise")),
        ("activity", "Pause before replying", "Wait twenty minutes before sending that message.", ""),
        ("activity", "Move", "Push-ups, a run, or stairs: physical effort drains the adrenaline.", ""),
    ],
    "fear": [
        ("music", "Ambient calm", "Slow, steady soundscapes", yt("ambient music for anxiety")),
        ("music", "Rain sounds", "Simple background noise to settle the mind", yt("rain sounds 1 hour")),
        ("video", "5-4-3-2-1 grounding", "Name what you can see, hear and feel", yt("5 4 3 2 1 grounding technique")),
        ("activity", "Write it down", "List what you are worried about and one small step for each.", ""),
        ("activity", "Slow your breath", "Breathe out for longer than you breathe in, for two minutes.", ""),
    ],
    "surprise": [
        ("music", "Discover something new", "A fresh-finds playlist", yt("new music discovery playlist")),
        ("music", "Indie picks", "Artists you may not know yet", yt("indie music playlist")),
        ("video", "Mind-blowing science", "Keep the curiosity going", yt("amazing science facts")),
        ("activity", "Capture it", "Note what surprised you while it is fresh.", ""),
        ("activity", "Learn one thing", "Spend fifteen minutes on something you have never tried.", ""),
    ],
    "disgust": [
        ("music", "Reset playlist", "Bright, clean pop to change the channel", yt("happy pop songs playlist")),
        ("music", "Classical focus", "Something orderly and calm", yt("classical music for focus")),
        ("video", "Nature scenes", "Mountains, oceans and quiet", yt("relaxing nature 4k")),
        ("activity", "Change the scene", "Tidy your space or move to a different room for a while.", ""),
        ("activity", "Name it", "Say exactly what bothered you. It usually shrinks once it is named.", ""),
    ],
    "neutral": [
        ("music", "Focus beats", "Background music for getting things done", yt("deep focus music")),
        ("music", "Chill mix", "Easy listening", yt("chill music mix")),
        ("video", "Ten-minute stretch", "Loosen up at your desk", yt("10 minute desk stretch")),
        ("activity", "Plan the next hour", "Pick one thing to finish before you check your phone.", ""),
        ("activity", "Drink some water", "Simple, and most of us forget.", ""),
    ],
}


def seed_recommendations(session: Session) -> None:
    if session.exec(select(Recommendation).limit(1)).first():
        return
    for emotion, items in STARTER.items():
        for kind, title, detail, url in items:
            session.add(Recommendation(emotion=emotion, kind=kind, title=title, detail=detail, url=url))
    session.commit()

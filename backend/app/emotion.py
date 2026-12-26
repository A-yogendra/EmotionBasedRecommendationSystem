"""Facial emotion analysis. DeepFace is loaded lazily so the API starts fast and tests can swap it out."""

import io
from dataclasses import dataclass
from typing import Protocol

import numpy as np
from PIL import Image, ImageOps

from .models import EMOTIONS


class NoFaceError(Exception):
    pass


@dataclass
class EmotionResult:
    emotion: str
    confidence: float
    scores: dict[str, float]  # 0-1, all seven emotions
    face: dict[str, int] | None  # x, y, w, h in the uploaded image's pixels


class Analyzer(Protocol):
    def analyze(self, image: bytes) -> EmotionResult: ...


def decode_image(data: bytes) -> np.ndarray:
    """Bytes -> BGR array (what OpenCV and DeepFace expect), honouring EXIF rotation from phones."""
    try:
        img = ImageOps.exif_transpose(Image.open(io.BytesIO(data))).convert("RGB")
    except Exception as e:
        raise ValueError("That file is not an image we can read.") from e
    return np.array(img)[:, :, ::-1].copy()


class DeepFaceAnalyzer:
    def __init__(self, detector: str = "opencv"):
        self.detector = detector

    def analyze(self, image: bytes) -> EmotionResult:
        from deepface import DeepFace  # heavy import (TensorFlow), done on first use

        frame = decode_image(image)
        results = DeepFace.analyze(frame, actions=["emotion"], detector_backend=self.detector, enforce_detection=False, silent=True)
        if not results:
            raise NoFaceError("No face found.")
        r = max(results, key=lambda x: x["region"]["w"] * x["region"]["h"])  # largest face = closest person
        region = r["region"]
        h, w = frame.shape[:2]
        whole_frame = region["w"] >= w * 0.98 and region["h"] >= h * 0.98
        if r.get("face_confidence", 1) == 0 or whole_frame:
            raise NoFaceError("No face found. Face the camera in good light and try again.")
        # DeepFace returns numpy float32 percentages; convert to plain floats (JSON-safe) that sum to 1.
        raw = {e: float(r["emotion"].get(e, 0)) for e in EMOTIONS}
        total = sum(raw.values()) or 1.0
        scores = {e: round(v / total, 4) for e, v in raw.items()}
        dominant = max(scores, key=scores.get)
        return EmotionResult(
            emotion=dominant,
            confidence=scores[dominant],
            scores=scores,
            face={k: int(region[k]) for k in ("x", "y", "w", "h")},
        )


_analyzer: Analyzer | None = None


def get_analyzer() -> Analyzer:
    global _analyzer
    if _analyzer is None:
        _analyzer = DeepFaceAnalyzer()
    return _analyzer

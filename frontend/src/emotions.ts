import type { Emotion } from "./api";

export const EMOTIONS: Emotion[] = ["happy", "neutral", "surprise", "sad", "fear", "angry", "disgust"];

export const emotionMeta: Record<Emotion, { label: string; color: string; soft: string; line: string }> = {
  happy: { label: "Happy", color: "#b45309", soft: "#fef3c7", line: "You look happy. Here is something to keep it going." },
  neutral: { label: "Neutral", color: "#475569", soft: "#e2e8f0", line: "Calm and steady. A few picks for a focused stretch." },
  surprise: { label: "Surprised", color: "#be185d", soft: "#fce7f3", line: "Something caught you off guard. Ride the curiosity." },
  sad: { label: "Sad", color: "#1d4ed8", soft: "#dbeafe", line: "You seem a little low. Go easy on yourself." },
  fear: { label: "Anxious", color: "#6d28d9", soft: "#ede9fe", line: "You look tense. These can help you settle." },
  angry: { label: "Angry", color: "#b91c1c", soft: "#fee2e2", line: "Something is frustrating you. Let's take the edge off." },
  disgust: { label: "Put off", color: "#047857", soft: "#d1fae5", line: "Something rubbed you the wrong way. Time for a reset." },
};

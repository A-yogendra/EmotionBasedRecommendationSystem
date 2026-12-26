export type User = { id: number; username: string; is_admin: boolean };
export type Emotion = "happy" | "sad" | "angry" | "fear" | "surprise" | "disgust" | "neutral";
export type Recommendation = { id: number; emotion: Emotion; kind: "music" | "video" | "activity"; title: string; detail: string; url: string };
export type Analysis = {
  id: number;
  emotion: Emotion;
  confidence: number;
  scores: Record<Emotion, number>;
  face: { x: number; y: number; w: number; h: number } | null;
  created_at: string;
  recommendations: Recommendation[];
};
export type History = { items: { id: number; emotion: Emotion; confidence: number; created_at: string }[]; counts: Record<Emotion, number> };

const TOKEN_KEY = "emotion.token";

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string | null) => {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable: session lasts until reload */
    }
  },
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  const token = tokenStore.get();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const res = await fetch(path, { ...init, headers });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof body.detail === "string" ? body.detail : Array.isArray(body.detail) ? body.detail[0]?.msg : null;
    throw new ApiError(res.status, detail ?? "Something went wrong. Please try again.");
  }
  return body as T;
}

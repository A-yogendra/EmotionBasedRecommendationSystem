import { useCallback, useEffect, useRef, useState } from "react";
import type { Analysis } from "../api";
import { emotionMeta } from "../emotions";

type Props = {
  busy: boolean;
  result: Analysis | null;
  onCapture: (image: Blob, previewUrl: string) => void;
  onReset: () => void;
};

type CamState = "idle" | "starting" | "live" | "denied" | "unavailable";

/**
 * Captures a frame in the browser and sends only that still image to the server.
 * The video stream never leaves the device.
 */
export function Camera({ busy, result, onCapture, onReset }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<CamState>("idle");
  const [still, setStill] = useState<{ url: string; w: number; h: number } | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState("unavailable");
      return;
    }
    setState("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 }, height: { ideal: 720 } }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState("live");
    } catch (e) {
      setState(e instanceof DOMException && e.name === "NotAllowedError" ? "denied" : "unavailable");
    }
  }, []);

  useEffect(() => stop, [stop]);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    const ctx = canvas.getContext("2d")!;
    // mirror so the still matches the selfie preview the user saw
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        setStill({ url, w: canvas.width, h: canvas.height });
        stop();
        setState("idle");
        onCapture(blob, url);
      },
      "image/jpeg",
      0.9,
    );
  };

  const fromFile = (file: File) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setStill({ url, w: img.naturalWidth, h: img.naturalHeight });
      stop();
      setState("idle");
      onCapture(file, url);
    };
    img.src = url;
  };

  const retake = () => {
    if (still) URL.revokeObjectURL(still.url);
    setStill(null);
    onReset();
    void start();
  };

  const face = result?.face;
  const meta = result ? emotionMeta[result.emotion] : null;

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#1f1c19]">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`absolute inset-0 h-full w-full -scale-x-100 object-cover ${state === "live" && !still ? "opacity-100" : "opacity-0"}`}
          aria-label="Camera preview"
        />
        {still ? (
          <div className="absolute inset-0">
            <img src={still.url} alt="Captured frame" className="h-full w-full object-cover" />
            {face && meta ? (
              <svg viewBox={`0 0 ${still.w} ${still.h}`} preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <rect x={face.x} y={face.y} width={face.w} height={face.h} fill="none" stroke={meta.color} strokeWidth={Math.max(3, still.w / 220)} rx="6" />
                <rect x={face.x} y={face.y - still.w / 22} width={still.w / 5.2} height={still.w / 24} fill={meta.color} rx="4" />
                <text x={face.x + still.w / 90} y={face.y - still.w / 70} fill="#fff" fontSize={still.w / 38} fontWeight="700" fontFamily="Manrope Variable, sans-serif">
                  {meta.label} {Math.round((result?.confidence ?? 0) * 100)}%
                </text>
              </svg>
            ) : null}
            {busy ? (
              <div className="absolute inset-0 grid place-items-center bg-black/40 text-[15px] font-semibold text-white">Reading your expression…</div>
            ) : null}
          </div>
        ) : null}

        {!still && state !== "live" ? (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-[15px] text-[#e9e4dc]">
            {state === "starting" ? (
              <p>Starting camera…</p>
            ) : state === "denied" ? (
              <p>Camera access was blocked. Allow it in your browser's address bar, or upload a photo instead.</p>
            ) : state === "unavailable" ? (
              <p>No camera found. You can upload a photo instead.</p>
            ) : (
              <div>
                <p className="text-[17px] font-semibold text-white">How are you feeling?</p>
                <p className="mt-1 text-[#cfc8be]">Take a photo and we'll read your expression. Only the photo is sent, never video.</p>
              </div>
            )}
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap gap-2.5">
        {still ? (
          <button onClick={retake} disabled={busy} className="rounded-lg bg-ink px-4 py-2.5 text-[15px] font-semibold text-white transition-opacity disabled:opacity-50">
            Take another
          </button>
        ) : state === "live" ? (
          <button onClick={capture} className="rounded-lg bg-brand px-5 py-2.5 text-[15px] font-semibold text-white transition-transform active:scale-[0.98]">
            Capture and analyse
          </button>
        ) : (
          <button
            onClick={start}
            disabled={state === "starting"}
            className="rounded-lg bg-brand px-5 py-2.5 text-[15px] font-semibold text-white transition-opacity disabled:opacity-50"
          >
            Turn on camera
          </button>
        )}
        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="rounded-lg border border-line bg-surface px-4 py-2.5 text-[15px] font-semibold transition-colors hover:border-ink-3 disabled:opacity-50"
        >
          Upload a photo
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) fromFile(f);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

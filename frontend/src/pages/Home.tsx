import { useCallback, useEffect, useState } from "react";
import { api, type Analysis, type History, type Recommendation } from "../api";
import { Camera } from "../components/Camera";
import { emotionMeta, EMOTIONS } from "../emotions";

const kindLabel: Record<Recommendation["kind"], string> = { music: "Listen", video: "Watch", activity: "Try" };

function Recommendations({ items }: { items: Recommendation[] }) {
  const groups = (["music", "video", "activity"] as const).map((k) => [k, items.filter((i) => i.kind === k)] as const).filter(([, v]) => v.length);
  return (
    <div className="mt-7 space-y-6">
      {groups.map(([kind, list]) => (
        <section key={kind}>
          <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-ink-3">{kindLabel[kind]}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">
            {list.map((r) => (
              <li key={r.id} className="py-3">
                {r.url ? (
                  <a href={r.url} target="_blank" rel="noreferrer" className="group flex items-start justify-between gap-4">
                    <span>
                      <span className="font-semibold group-hover:underline group-hover:underline-offset-4">{r.title}</span>
                      {r.detail ? <span className="block text-[14px] text-ink-2">{r.detail}</span> : null}
                    </span>
                    <span aria-hidden="true" className="mt-0.5 text-ink-3 transition-transform group-hover:translate-x-0.5">
                      ↗
                    </span>
                  </a>
                ) : (
                  <div>
                    <span className="font-semibold">{r.title}</span>
                    {r.detail ? <span className="block text-[14px] text-ink-2">{r.detail}</span> : null}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Result({ result }: { result: Analysis }) {
  const meta = emotionMeta[result.emotion];
  const ordered = EMOTIONS.slice().sort((a, b) => result.scores[b] - result.scores[a]);
  return (
    <div>
      <p className="text-[14px] font-semibold text-ink-3">You look</p>
      <h2 className="text-[clamp(2.4rem,5vw,3.4rem)] font-extrabold leading-none tracking-[-0.04em]" style={{ color: meta.color }}>
        {meta.label}
      </h2>
      <p className="mt-3 text-[16px] text-ink-2">{meta.line}</p>
      <dl className="mt-6 space-y-2">
        {ordered.map((e) => (
          <div key={e} className="grid grid-cols-[84px_1fr_44px] items-center gap-3 text-[14px]">
            <dt className={e === result.emotion ? "font-bold" : "text-ink-2"}>{emotionMeta[e].label}</dt>
            <dd className="h-2 overflow-hidden rounded-full bg-line">
              <span
                className="block h-full rounded-full transition-[width] duration-700"
                style={{ width: `${Math.max(result.scores[e] * 100, 1.5)}%`, background: e === result.emotion ? meta.color : "#b8b1a7" }}
              />
            </dd>
            <dd className="text-right text-[13px] text-ink-3 tabular">{Math.round(result.scores[e] * 100)}%</dd>
          </div>
        ))}
      </dl>
      <Recommendations items={result.recommendations} />
    </div>
  );
}

function HistoryPanel({ history }: { history: History | null }) {
  if (!history) return null;
  const total = Object.values(history.counts).reduce((a, b) => a + b, 0);
  return (
    <section className="mt-12 rounded-xl border border-line bg-surface p-5 sm:p-6" aria-labelledby="history">
      <h2 id="history" className="text-[18px] font-extrabold tracking-[-0.02em]">
        Your mood history
      </h2>
      {total === 0 ? (
        <p className="mt-2 text-[15px] text-ink-2">Nothing yet. Your first reading will show up here.</p>
      ) : (
        <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
          <div>
            <div className="flex h-3 overflow-hidden rounded-full" role="img" aria-label="Share of each emotion across all readings">
              {EMOTIONS.filter((e) => history.counts[e]).map((e) => (
                <span key={e} style={{ width: `${(history.counts[e] / total) * 100}%`, background: emotionMeta[e].color }} />
              ))}
            </div>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[14px]">
              {EMOTIONS.map((e) => (
                <li key={e} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: emotionMeta[e].color }} aria-hidden="true" />
                    {emotionMeta[e].label}
                  </span>
                  <span className="text-ink-3 tabular">{history.counts[e]}</span>
                </li>
              ))}
            </ul>
          </div>
          <ol className="divide-y divide-line text-[14px]">
            {history.items.slice(0, 8).map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 py-2">
                <span className="font-semibold" style={{ color: emotionMeta[h.emotion].color }}>
                  {emotionMeta[h.emotion].label}
                </span>
                <span className="text-ink-3 tabular">
                  {new Date(h.created_at.endsWith("Z") ? h.created_at : `${h.created_at}Z`).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

export default function Home() {
  const [result, setResult] = useState<Analysis | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<History | null>(null);

  const loadHistory = useCallback(() => {
    api<History>("/api/emotions/history").then(setHistory).catch(() => undefined);
  }, []);
  useEffect(loadHistory, [loadHistory]);

  const analyse = async (image: Blob) => {
    setBusy(true);
    setError(null);
    setResult(null);
    const form = new FormData();
    form.append("image", image, "capture.jpg");
    try {
      setResult(await api<Analysis>("/api/emotions/analyze", { method: "POST", body: form }));
      loadHistory();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
        <Camera
          busy={busy}
          result={result}
          onCapture={(img) => analyse(img)}
          onReset={() => {
            setResult(null);
            setError(null);
          }}
        />
        <div aria-live="polite">
          {error ? (
            <div role="alert" className="rounded-xl border border-[#fecdca] bg-[#fef3f2] p-5 text-[15px] text-danger">
              <p className="font-bold">We couldn't read that one.</p>
              <p className="mt-1">{error}</p>
            </div>
          ) : result ? (
            <Result result={result} />
          ) : busy ? (
            <p className="text-[16px] text-ink-2">Reading your expression…</p>
          ) : (
            <div>
              <h1 className="text-[clamp(2rem,4vw,2.8rem)] font-extrabold leading-[1.05] tracking-[-0.035em]">Let's see how you're doing.</h1>
              <p className="mt-4 max-w-[46ch] text-[16px] leading-relaxed text-ink-2">
                Turn on your camera and take a photo. The model scores seven emotions, then suggests music, videos and small things to try for the one it sees most.
              </p>
              <ol className="mt-6 space-y-2 text-[15px] text-ink-2">
                <li>1. Face the camera in good light.</li>
                <li>2. Capture, and wait a moment while the model reads your expression.</li>
                <li>3. Pick something from your recommendations.</li>
              </ol>
            </div>
          )}
        </div>
      </div>
      <HistoryPanel history={history} />
    </>
  );
}

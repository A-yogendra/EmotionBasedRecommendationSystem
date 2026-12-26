import { useEffect, useState, type FormEvent } from "react";
import { api, type Emotion, type Recommendation } from "../api";
import { emotionMeta, EMOTIONS } from "../emotions";

type Stats = { users: number; analyses: number; by_emotion: Record<Emotion, number> };
type Draft = { emotion: Emotion; kind: Recommendation["kind"]; title: string; detail: string; url: string };
const empty: Draft = { emotion: "happy", kind: "music", title: "", detail: "", url: "" };

export default function Admin() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [filter, setFilter] = useState<Emotion>("happy");
  const [draft, setDraft] = useState<Draft>(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api<Stats>("/api/admin/stats").then(setStats).catch(() => undefined);
    api<Recommendation[]>("/api/admin/recommendations").then(setRecs).catch(() => undefined);
  };
  useEffect(load, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api(editing ? `/api/admin/recommendations/${editing}` : "/api/admin/recommendations", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(draft),
      });
      setDraft({ ...empty, emotion: draft.emotion });
      setEditing(null);
      setFilter(draft.emotion);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  };

  const remove = async (id: number) => {
    if (!confirm("Delete this recommendation?")) return;
    await api(`/api/admin/recommendations/${id}`, { method: "DELETE" });
    load();
  };

  const input = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[14px] outline-none focus:border-brand";
  const shown = recs.filter((r) => r.emotion === filter);

  return (
    <div>
      <h1 className="text-[28px] font-extrabold tracking-[-0.03em]">Admin</h1>
      {stats ? (
        <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
          <div>
            <dt className="text-[13px] font-semibold text-ink-3">Users</dt>
            <dd className="text-[26px] font-extrabold tabular">{stats.users}</dd>
          </div>
          <div>
            <dt className="text-[13px] font-semibold text-ink-3">Readings</dt>
            <dd className="text-[26px] font-extrabold tabular">{stats.analyses}</dd>
          </div>
          {EMOTIONS.map((e) => (
            <div key={e}>
              <dt className="text-[13px] font-semibold" style={{ color: emotionMeta[e].color }}>
                {emotionMeta[e].label}
              </dt>
              <dd className="text-[26px] font-extrabold tabular">{stats.by_emotion[e]}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
        <section>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by emotion">
            {EMOTIONS.map((e) => (
              <button
                key={e}
                role="tab"
                aria-selected={filter === e}
                onClick={() => setFilter(e)}
                className={`rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${filter === e ? "text-white" : "bg-surface text-ink-2 hover:text-ink"}`}
                style={filter === e ? { background: emotionMeta[e].color } : undefined}
              >
                {emotionMeta[e].label}
              </button>
            ))}
          </div>
          <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
            {shown.length === 0 ? <li className="p-4 text-[14px] text-ink-3">No recommendations for this emotion yet.</li> : null}
            {shown.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-4 p-4">
                <div className="min-w-0">
                  <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink-3">{r.kind}</span>
                  <p className="font-semibold">{r.title}</p>
                  {r.detail ? <p className="text-[14px] text-ink-2">{r.detail}</p> : null}
                  {r.url ? <p className="truncate text-[13px] text-ink-3">{r.url}</p> : null}
                </div>
                <div className="flex shrink-0 gap-2 text-[13px] font-semibold">
                  <button
                    onClick={() => {
                      setEditing(r.id);
                      setDraft({ emotion: r.emotion, kind: r.kind, title: r.title, detail: r.detail, url: r.url });
                    }}
                    className="rounded-md border border-line px-2.5 py-1 hover:border-ink-3"
                  >
                    Edit
                  </button>
                  <button onClick={() => remove(r.id)} className="rounded-md border border-line px-2.5 py-1 text-danger hover:border-danger">
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <form onSubmit={save} className="h-fit rounded-xl border border-line bg-surface p-5">
          <h2 className="text-[17px] font-extrabold">{editing ? "Edit recommendation" : "Add a recommendation"}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="text-[13px] font-semibold">
              Emotion
              <select className={`${input} mt-1`} value={draft.emotion} onChange={(e) => setDraft({ ...draft, emotion: e.target.value as Emotion })}>
                {EMOTIONS.map((e) => (
                  <option key={e} value={e}>
                    {emotionMeta[e].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[13px] font-semibold">
              Type
              <select className={`${input} mt-1`} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value as Draft["kind"] })}>
                <option value="music">Music</option>
                <option value="video">Video</option>
                <option value="activity">Activity</option>
              </select>
            </label>
          </div>
          <label className="mt-3 block text-[13px] font-semibold">
            Title
            <input className={`${input} mt-1`} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} required maxLength={120} />
          </label>
          <label className="mt-3 block text-[13px] font-semibold">
            Description
            <input className={`${input} mt-1`} value={draft.detail} onChange={(e) => setDraft({ ...draft, detail: e.target.value })} maxLength={300} />
          </label>
          <label className="mt-3 block text-[13px] font-semibold">
            Link (optional)
            <input className={`${input} mt-1`} type="url" placeholder="https://" value={draft.url} onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
          </label>
          {error ? (
            <p role="alert" className="mt-3 text-[13px] text-danger">
              {error}
            </p>
          ) : null}
          <div className="mt-4 flex gap-2">
            <button className="rounded-lg bg-brand px-4 py-2 text-[14px] font-bold text-white">{editing ? "Save changes" : "Add"}</button>
            {editing ? (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setDraft(empty);
                }}
                className="rounded-lg border border-line px-4 py-2 text-[14px] font-semibold"
              >
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}

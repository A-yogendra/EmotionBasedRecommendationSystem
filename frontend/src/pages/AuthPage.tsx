import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import { emotionMeta, EMOTIONS } from "../emotions";

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const { user, signIn } = useAuth();
  const nav = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signIn(username.trim(), password, mode);
      nav("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  const isLogin = mode === "login";
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-ink p-8 text-white sm:p-12">
        <div className="text-[17px] font-extrabold tracking-[-0.02em]">
          Mood<span className="text-[#a5b4fc]">Match</span>
        </div>
        <div className="my-12">
          <h1 className="max-w-[14ch] text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.02] tracking-[-0.035em]">
            Music and ideas that match how you feel.
          </h1>
          <p className="mt-5 max-w-[46ch] text-[16px] leading-relaxed text-[#d6d0c7]">
            Take a photo, and a deep-learning model reads your facial expression. You get songs, videos and small things to try, picked for that mood.
          </p>
          <ul className="mt-8 flex flex-wrap gap-2" aria-label="Emotions it recognises">
            {EMOTIONS.map((e) => (
              <li key={e} className="rounded-full px-3 py-1 text-[13px] font-semibold" style={{ background: emotionMeta[e].soft, color: emotionMeta[e].color }}>
                {emotionMeta[e].label}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[13px] text-[#a39b90]">Only the photo you take is sent for analysis. Video never leaves your device.</p>
      </section>

      <section className="flex items-center justify-center p-8 sm:p-12">
        <form onSubmit={submit} className="w-full max-w-sm" noValidate>
          <h2 className="text-[26px] font-extrabold tracking-[-0.025em]">{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p className="mt-1.5 text-[15px] text-ink-2">{isLogin ? "Sign in to see your recommendations." : "It takes ten seconds."}</p>

          <label className="mt-8 block text-[14px] font-semibold" htmlFor="username">
            Username
          </label>
          <input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-brand"
            required
            minLength={3}
          />
          <label className="mt-4 block text-[14px] font-semibold" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-[15px] outline-none focus:border-brand"
            required
            minLength={8}
          />
          {!isLogin ? <p className="mt-1.5 text-[13px] text-ink-3">At least 8 characters.</p> : null}

          {error ? (
            <p role="alert" className="mt-4 rounded-lg bg-[#fef3f2] px-3.5 py-2.5 text-[14px] text-danger">
              {error}
            </p>
          ) : null}

          <button disabled={busy} className="mt-6 w-full rounded-lg bg-brand py-3 text-[15px] font-bold text-white transition-opacity disabled:opacity-60">
            {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
          </button>
          <p className="mt-5 text-center text-[14px] text-ink-2">
            {isLogin ? "New here? " : "Already have an account? "}
            <Link to={isLogin ? "/register" : "/login"} className="font-semibold text-brand underline-offset-4 hover:underline">
              {isLogin ? "Create an account" : "Sign in"}
            </Link>
          </p>
        </form>
      </section>
    </div>
  );
}

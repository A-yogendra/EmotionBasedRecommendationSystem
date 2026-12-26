import type { ReactNode } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth";
import Admin from "./pages/Admin";
import AuthPage from "./pages/AuthPage";
import Home from "./pages/Home";

function Shell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  return (
    <div className="min-h-svh">
      <header className="border-b border-line bg-surface/70 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="text-[16px] font-extrabold tracking-[-0.02em]">
            Mood<span className="text-brand">Match</span>
          </Link>
          <nav className="flex items-center gap-4 text-[14px] font-semibold">
            {user?.is_admin ? (
              <Link to="/admin" className="text-ink-2 hover:text-ink">
                Admin
              </Link>
            ) : null}
            <span className="hidden text-ink-3 sm:inline">{user?.username}</span>
            <button onClick={signOut} className="rounded-md border border-line px-3 py-1.5 hover:border-ink-3">
              Sign out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}

function RequireUser({ admin = false, children }: { admin?: boolean; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-ink-3">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && !user.is_admin) return <Navigate to="/" replace />;
  return <Shell>{children}</Shell>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route
        path="/"
        element={
          <RequireUser>
            <Home />
          </RequireUser>
        }
      />
      <Route
        path="/admin"
        element={
          <RequireUser admin>
            <Admin />
          </RequireUser>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

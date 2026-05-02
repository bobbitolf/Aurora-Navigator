import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Spinner } from "@/components/ui";

export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const next = params.get("next");
  const customerHint = params.get("role") === "customer";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If the user is already signed in, redirect declaratively (no side-effects in render).
  if (user) {
    if (user.role === "admin" || user.role === "superadmin") {
      return <Navigate to={next ?? "/admin"} replace />;
    }
    if (user.role === "vendor") {
      return <Navigate to={next ?? "/vendor"} replace />;
    }
    // customers fall through and see the form (with a friendly hint)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const u = await login(email.trim(), password);
      if (u.role === "admin" || u.role === "superadmin") {
        navigate(next ?? "/admin", { replace: true });
      } else if (u.role === "vendor") {
        navigate(next ?? "/vendor", { replace: true });
      } else {
        setError(
          "Customer accounts use the mobile app. Sign in with a vendor or admin account.",
        );
      }
    } catch (err) {
      setError((err as Error).message ?? "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-aurora-green to-aurora-blue text-midnight shadow-glow">
            <span className="font-display text-lg font-bold">P</span>
          </div>
          <div>
            <div className="font-display text-2xl font-bold">PickRV Portal</div>
            <div className="text-xs uppercase tracking-widest text-frost">
              Vendor &amp; Admin Console
            </div>
          </div>
        </div>

        <div className="glass-card-strong p-6">
          <h1 className="font-display text-xl font-semibold">Sign in</h1>
          <p className="mt-1 text-sm text-frost">
            Use your PickRV.com vendor or admin credentials.
          </p>
          {customerHint ? (
            <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Customer accounts are managed in the mobile app, not here.
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="you@business.com"
              />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-full"
            >
              {submitting ? <Spinner size={16} /> : "Sign in"}
            </button>
          </form>

          <div className="mt-5 border-t border-white/5 pt-4 text-center text-xs text-frost">
            New to PickRV?{" "}
            <Link
              to="/register"
              className="font-semibold text-aurora-green hover:underline"
            >
              Become a vendor →
            </Link>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-frost">
          PickRV.com — multi-vendor RV &amp; recreational rental marketplace
        </p>
      </div>
    </div>
  );
}

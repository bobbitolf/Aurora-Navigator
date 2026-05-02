import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Spinner } from "@/components/ui";
import { CheckCircle2 } from "lucide-react";

const VENDOR_BENEFITS = [
  "Reach customers across all 50 states",
  "Built-in payments via Stripe Connect (commission from 15%)",
  "Calendar, bookings, payouts in one dashboard",
  "Free to list — pay only when you earn",
];

export function RegisterPage() {
  const { register, user } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreeTos, setAgreeTos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (user) {
    if (user.role === "admin" || user.role === "superadmin") {
      return <Navigate to="/admin" replace />;
    }
    if (user.role === "vendor") {
      return <Navigate to="/vendor" replace />;
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!agreeTos) {
      setError("Please agree to the Vendor Agreement to continue.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const u = await register({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        businessName: businessName.trim(),
        role: "vendor",
      });
      if (u.role === "vendor") {
        navigate("/vendor", { replace: true });
      } else {
        setError("Account created, but role mismatch. Contact support.");
      }
    } catch (err) {
      setError((err as Error).message ?? "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-aurora-green to-aurora-blue text-midnight shadow-glow">
            <span className="font-display text-lg font-bold">P</span>
          </div>
          <div>
            <div className="font-display text-2xl font-bold">PickRV Portal</div>
            <div className="text-xs uppercase tracking-widest text-frost">
              Become a Vendor
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="glass-card-strong p-6">
            <h1 className="font-display text-2xl font-semibold">
              List your fleet on PickRV
            </h1>
            <p className="mt-1 text-sm text-frost">
              Free vendor account. Approval typically takes 1–2 business days.
            </p>

            <form onSubmit={onSubmit} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="fullName">
                    Your name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="input"
                    placeholder="Jane Smith"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="businessName">
                    Business name
                  </label>
                  <input
                    id="businessName"
                    type="text"
                    autoComplete="organization"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="input"
                    placeholder="Acme RV Rentals"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="email">
                  Business email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="hello@yourbusiness.com"
                />
              </div>

              <div>
                <label className="label" htmlFor="password">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  placeholder="At least 8 characters"
                />
              </div>

              <label className="flex items-start gap-2 text-xs text-frost">
                <input
                  type="checkbox"
                  checked={agreeTos}
                  onChange={(e) => setAgreeTos(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  I agree to the PickRV Vendor Agreement, Terms of Service, and
                  Privacy Policy. I understand PickRV charges a platform
                  commission on completed bookings (default 15%, varies by
                  category).
                </span>
              </label>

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
                {submitting ? <Spinner size={16} /> : "Create vendor account"}
              </button>
            </form>

            <div className="mt-4 text-center text-xs text-frost">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-aurora-green hover:underline">
                Sign in
              </Link>
            </div>
          </div>

          <div className="glass-card-strong p-6">
            <div className="text-xs font-semibold uppercase tracking-widest text-aurora-green">
              Why PickRV
            </div>
            <h2 className="mt-2 font-display text-xl font-semibold">
              The easiest way to rent out your gear
            </h2>
            <ul className="mt-4 space-y-3">
              {VENDOR_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-2 text-sm text-snow">
                  <CheckCircle2 size={18} className="mt-0.5 flex-shrink-0 text-aurora-green" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-xs text-frost">
              <div className="font-semibold text-snow">Looking to rent?</div>
              <p className="mt-1">
                Customer accounts live in the PickRV mobile app. Search the App
                Store for &quot;PickRV&quot; or scan the QR on{" "}
                <a
                  href="/"
                  className="font-semibold text-aurora-green hover:underline"
                >
                  pickrv.com
                </a>
                .
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-xs text-frost">
          PickRV.com — multi-vendor RV &amp; recreational rental marketplace
        </p>
      </div>
    </div>
  );
}

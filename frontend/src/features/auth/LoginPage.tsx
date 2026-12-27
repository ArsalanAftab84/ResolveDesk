import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Clock, Building2, AlertCircle } from "lucide-react";
import { getHomeRouteForRole, useAuth } from "./AuthContext";

const DEV_ACCOUNTS = [
  { label: "IT Lead", email: "lead@rdesk.local" },
  { label: "Support Alpha", email: "support.alpha@rdesk.local" },
  { label: "Support Beta", email: "support.beta@rdesk.local" },
  { label: "Employee Alpha", email: "emp.alpha@rdesk.local" },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("lead@rdesk.local");
  const [password, setPassword] = useState("Password123!");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(email, password);
      navigate(getHomeRouteForRole(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      {/* Left Brand Panel (#012840 with #F15A3B highlights) */}
      <div className="flex flex-col justify-between bg-[#012840] p-10 text-[#FFFFFF]">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F15A3B] text-lg font-extrabold text-[#FFFFFF]">
            R
          </div>
          <div>
            <div className="text-xl font-bold tracking-tight">RDesk</div>
            <div className="text-xs text-white/70">Enterprise ITSM Platform</div>
          </div>
        </div>

        <div className="my-12 max-w-md space-y-6">
          <div className="inline-block rounded-full bg-[#F15A3B]/20 px-3 py-1 text-xs font-semibold text-[#F15A3B]">
            MULTI-COMPANY IT SERVICE DESK
          </div>
          <h1 className="text-4xl font-bold leading-tight">
            Unified IT support across{" "}
            <span className="text-[#F15A3B]">all companies</span>, zero missed SLAs.
          </h1>
          <p className="text-sm leading-relaxed text-white/75">
            Strict tenant isolation per company, automated 15-minute email &
            30-minute WhatsApp escalations, and instant IT Lead cross-company
            override.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-4 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <Building2 className="mb-2 h-5 w-5 text-[#F15A3B]" />
              <div className="text-xs font-semibold">Tenant Isolated</div>
              <div className="text-[11px] text-white/60">9–10+ Companies</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <Clock className="mb-2 h-5 w-5 text-[#F15A3B]" />
              <div className="text-xs font-semibold">15m / 30m SLA</div>
              <div className="text-[11px] text-white/60">Email + WhatsApp</div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3">
              <ShieldCheck className="mb-2 h-5 w-5 text-[#F15A3B]" />
              <div className="text-xs font-semibold">4-Role RBAC</div>
              <div className="text-[11px] text-white/60">Lead Override Ready</div>
            </div>
          </div>
        </div>

        <div className="text-xs text-white/50">
          © {new Date().getFullYear()} RDesk ITSM. All rights reserved.
        </div>
      </div>

      {/* Right Login Form (#FFFFFF background, #012840 text, #F15A3B primary button) */}
      <div className="flex items-center justify-center bg-[#FFFFFF] p-8">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-[#012840]">Sign in to RDesk</h2>
            <p className="mt-1 text-sm text-[#012840]/65">
              Enter your corporate credentials to access your workspace.
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                Work Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B] focus:ring-2 focus:ring-[#F15A3B]/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#012840]">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B] focus:ring-2 focus:ring-[#F15A3B]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#F15A3B] px-4 py-2.5 text-sm font-semibold text-[#FFFFFF] transition hover:bg-[#d94b2d] disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          {/* Quick Dev Role Switcher */}
          <div className="border-t border-[#012840]/10 pt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#012840]/50">
              Quick Dev Fill (Password: Password123!)
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEV_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("Password123!");
                  }}
                  className="rounded-lg border border-[#012840]/15 px-2.5 py-1.5 text-left text-xs font-medium text-[#012840] transition hover:border-[#F15A3B] hover:bg-[#F15A3B]/5"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
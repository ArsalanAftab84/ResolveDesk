import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, CheckCircle2, AlertTriangle, ArrowLeft } from "lucide-react";
import { apiRequest } from "../../shared/api/client";

interface HealthResponse {
  status: string;
  database: string;
  redis: string;
  whatsapp_mode: string;
}

export function HealthPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function fetchHealth() {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<HealthResponse>("/health", {}, false);
      setHealth(data);
    } catch (err) {
      setHealth(null);
      setError(err instanceof Error ? err.message : "Backend unreachable");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHealth();
  }, []);

  const rows = health
    ? [
        { label: "API", value: health.status },
        { label: "PostgreSQL", value: health.database },
        { label: "Redis", value: health.redis },
        { label: "WhatsApp Mode", value: health.whatsapp_mode },
      ]
    : [];

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#012840] p-6">
      <div className="w-full max-w-lg rounded-2xl bg-[#FFFFFF] p-8 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#012840]/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F15A3B] font-extrabold text-[#FFFFFF]">
              R
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#012840]">
                RDesk System Health
              </h1>
              <p className="text-xs text-[#012840]/60">
                Live backend & infrastructure check
              </p>
            </div>
          </div>

          <button
            onClick={fetchHealth}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg bg-[#F15A3B] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] transition hover:bg-[#d94b2d] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        <div className="mt-6">
          {loading && !health && (
            <div className="text-sm text-[#012840]/70">Checking services...</div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {health && (
            <div className="space-y-2.5">
              {rows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-lg border border-[#012840]/10 bg-[#F8FAFC] px-4 py-3 text-sm"
                >
                  <span className="font-semibold text-[#012840]">{row.label}</span>
                  <span className="flex items-center gap-1.5 font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6 border-t border-[#012840]/10 pt-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F15A3B] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to RDesk
          </Link>
        </div>
      </div>
    </div>
  );
}
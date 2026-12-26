import { useEffect, useState } from "react";
import axios from "axios";

interface HealthResponse {
  status: string;
  app: string;
  database: string;
  redis: string;
  whatsapp_mode: string;
}

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    axios
      .get<HealthResponse>("/api/v1/health")
      .then((res) => setHealth(res.data))
      .catch(() => setError("Cannot reach RDesk API on port 8000."));
  }, []);

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
        <h1 className="text-xl font-semibold text-slate-900">RDesk</h1>
        <p className="text-sm text-slate-600">
          IT Support & Ticketing Platform — Initial scaffold verification
        </p>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 text-red-700 text-sm">
            {error}
          </div>
        )}

        {health && (
          <div className="space-y-2 text-sm bg-emerald-50 text-emerald-900 p-4 rounded-lg">
            <div><strong>API:</strong> {health.status}</div>
            <div><strong>PostgreSQL (rdesk_dev):</strong> {health.database}</div>
            <div><strong>Redis:</strong> {health.redis}</div>
            <div><strong>WhatsApp:</strong> {health.whatsapp_mode}</div>
          </div>
        )}
      </div>
    </main>
  );
}
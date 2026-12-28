import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import type { TicketStatus } from "../../shared/types";

interface SlaTimerProps {
  status: TicketStatus;
  slaL1DueAt: string | null;
  slaL2DueAt: string | null;
  acceptedAt: string | null;
  compact?: boolean;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function SlaTimer({
  status,
  slaL1DueAt,
  slaL2DueAt,
  acceptedAt,
  compact = false,
}: SlaTimerProps) {
  const [now, setNow] = useState(() => Date.now());

  const isTerminal = status === "resolved" || status === "closed";
  const isAccepted =
    Boolean(acceptedAt) &&
    status !== "pending_acceptance" &&
    status !== "escalated_l1" &&
    status !== "escalated_l2";

  useEffect(() => {
    if (isTerminal || isAccepted) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isTerminal, isAccepted]);

  if (isTerminal) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
        <CheckCircle2 className="h-3 w-3" />
        Closed
      </span>
    );
  }

  if (isAccepted) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-[#012840]/10 px-2 py-0.5 text-[11px] font-bold text-[#012840]">
        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
        SLA Met
      </span>
    );
  }

  const l1Ms = slaL1DueAt ? new Date(slaL1DueAt).getTime() - now : null;
  const l2Ms = slaL2DueAt ? new Date(slaL2DueAt).getTime() - now : null;

  // L2 Breached (30m+)
  if (status === "escalated_l2" || (l2Ms !== null && l2Ms <= 0)) {
    return (
      <span className="inline-flex animate-pulse items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-extrabold text-[#FFFFFF]">
        <AlertTriangle className="h-3.5 w-3.5" />
        {compact ? "L2 BREACHED" : "L2 BREACHED — Lead Alerted"}
      </span>
    );
  }

  // L1 Breached (15m–30m)
  if (status === "escalated_l1" || (l1Ms !== null && l1Ms <= 0)) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-md bg-[#F15A3B] px-2.5 py-1 text-[11px] font-extrabold text-[#FFFFFF]">
        <AlertTriangle className="h-3.5 w-3.5" />
        L1 Breached {l2Ms !== null ? `• L2 in ${formatRemaining(l2Ms)}` : ""}
      </span>
    );
  }

  // Pending Acceptance — Active Countdown to L1
  const urgent = l1Ms !== null && l1Ms < 3 * 60 * 1000;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-bold ${
        urgent
          ? "animate-pulse bg-[#F15A3B] text-[#FFFFFF]"
          : "bg-[#F15A3B]/15 text-[#F15A3B]"
      }`}
    >
      <Clock className="h-3.5 w-3.5" />
      {l1Ms !== null ? `L1 in ${formatRemaining(l1Ms)}` : "Pending SLA"}
    </span>
  );
}

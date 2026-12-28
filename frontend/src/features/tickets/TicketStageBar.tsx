import type { TicketStatus } from "../../shared/types";

interface TicketStageBarProps {
  status: TicketStatus;
  createdAt: string;
  acceptedAt: string | null;
  resolvedAt: string | null;
}

function formatStamp(iso: string | null): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleString([], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function TicketStageBar({
  status,
  createdAt,
  acceptedAt,
  resolvedAt,
}: TicketStageBarProps) {
  const activeIdx =
    status === "resolved" || status === "closed"
      ? 2
      : status === "in_progress" || status === "waiting_on_user"
      ? 1
      : 0;

  const stages = [
    {
      label: "Triage / Pending",
      time: formatStamp(createdAt),
    },
    {
      label: status === "waiting_on_user" ? "Waiting on User" : "In Progress",
      time: formatStamp(acceptedAt),
    },
    {
      label: status === "closed" ? "Closed" : "Resolved",
      time: formatStamp(resolvedAt),
    },
  ];

  return (
    <div className="flex w-full items-stretch select-none">
      {stages.map((stage, idx) => {
        const isDone = idx < activeIdx;
        const isActive = idx === activeIdx;

        const colorClass = isDone
          ? "bg-[#012840] text-[#FFFFFF]"
          : isActive
          ? "bg-[#F15A3B] text-[#FFFFFF]"
          : "bg-[#E2E8F0] text-[#012840]/55";

        const clipPath =
          idx === 0
            ? "polygon(0% 0%, calc(100% - 16px) 0%, 100% 50%, calc(100% - 16px) 100%, 0% 100%)"
            : "polygon(0% 0%, calc(100% - 16px) 0%, 100% 50%, calc(100% - 16px) 100%, 0% 100%, 16px 50%)";

        return (
          <div
            key={stage.label}
            style={{ clipPath }}
            className={`flex flex-1 flex-col items-center justify-center py-2.5 text-center transition ${
              idx > 0 ? "-ml-2.5 pl-6 pr-5" : "pl-4 pr-6"
            } ${colorClass}`}
          >
            <span className="text-xs font-extrabold tracking-wide">
              {stage.label}
            </span>
            <span
              className={`mt-0.5 text-[10px] font-medium ${
                isDone || isActive ? "text-white/85" : "text-[#012840]/45"
              }`}
            >
              {stage.time || "—"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
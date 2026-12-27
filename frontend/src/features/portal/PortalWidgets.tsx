/* eslint-disable react-refresh/only-export-components */
import { Flag, Image as ImageIcon, Trash2 } from "lucide-react";
import type { TicketPriority } from "../../shared/types";

export type SubmissionType = "Complaint" | "Request";

export interface AttachedScreenshot {
  id: string;
  file: File;
  name: string;
  previewUrl: string;
}

export const MAX_SCREENSHOTS = 3;

export const TOPIC_GROUPS: Record<SubmissionType, Record<string, string[]>> = {
  Complaint: {
    "Email / Gmail": [
      "Gmail login issue",
      "Email not sending / receiving",
      "Outlook sync error",
      "Mailbox storage full",
    ],
    Printer: [
      "Printer not printing",
      "Printer is not turning on",
      "Printer stuck in progress",
      "Printer memory full / paper jam",
    ],
    "Network & VPN": [
      "No internet / Wi-Fi drop",
      "VPN connection failing",
      "Slow network speed",
    ],
    "Hardware / Laptop": [
      "Blue screen / crash",
      "Slow performance / freezing",
      "Display / keyboard issue",
    ],
    "Software & Access": [
      "Application crashing",
      "Password reset / locked out",
      "ERP / internal portal error",
    ],
  },
  Request: {
    "Hardware Request": [
      "New laptop / desktop",
      "Monitor / keyboard / mouse",
      "Headset / docking station",
    ],
    "Software & License": [
      "New software installation",
      "Microsoft 365 / Email account",
      "License renewal / upgrade",
    ],
    "Access & Permissions": [
      "VPN access request",
      "Shared folder / Drive access",
      "New employee IT onboarding",
    ],
    "IT Support Assistance": [
      "Workstation setup / relocation",
      "Meeting room AV setup",
      "Data backup / transfer",
    ],
  },
};

const PRIORITY_MARKERS: {
  value: TicketPriority;
  label: string;
  iconClass: string;
  barClass: string;
  activeRing: string;
  bars: number;
}[] = [
  {
    value: "low",
    label: "Low",
    iconClass: "text-emerald-600",
    barClass: "bg-emerald-600",
    activeRing: "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20",
    bars: 1,
  },
  {
    value: "medium",
    label: "Medium",
    iconClass: "text-[#012840]",
    barClass: "bg-[#012840]",
    activeRing: "border-[#012840] bg-[#012840]/10 ring-2 ring-[#012840]/20",
    bars: 2,
  },
  {
    value: "high",
    label: "High",
    iconClass: "text-[#F15A3B]",
    barClass: "bg-[#F15A3B]",
    activeRing: "border-[#F15A3B] bg-[#F15A3B]/10 ring-2 ring-[#F15A3B]/25",
    bars: 3,
  },
  {
    value: "critical",
    label: "Critical",
    iconClass: "text-red-600",
    barClass: "bg-red-600",
    activeRing: "border-red-600 bg-red-50 ring-2 ring-red-600/25",
    bars: 4,
  },
];

export function getDefaultTopicValue(type: SubmissionType): string {
  const firstCat = Object.keys(TOPIC_GROUPS[type])[0];
  const firstSub = TOPIC_GROUPS[type][firstCat][0];
  return `${firstCat}||${firstSub}`;
}

export function PriorityPicker({
  value,
  onChange,
}: {
  value: TicketPriority;
  onChange: (next: TicketPriority) => void;
}) {
  const active = PRIORITY_MARKERS.find((m) => m.value === value);

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-[11px] font-bold uppercase tracking-wide text-[#012840]">
          Priority
        </label>
        <span className="text-[10px] font-bold uppercase text-[#F15A3B]">
          {active?.label}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {PRIORITY_MARKERS.map((marker) => {
          const isSelected = value === marker.value;
          return (
            <button
              key={marker.value}
              type="button"
              onClick={() => onChange(marker.value)}
              title={`${marker.label} Priority`}
              aria-label={`${marker.label} Priority`}
              className={`flex h-10 flex-col items-center justify-center rounded-xl border transition ${
                isSelected
                  ? marker.activeRing
                  : "border-[#012840]/15 bg-[#F8FAFC] hover:border-[#012840]/40"
              }`}
            >
              <Flag
                className={`h-4 w-4 ${marker.iconClass} ${
                  isSelected ? "fill-current" : ""
                }`}
              />
              <div className="mt-1 flex items-end gap-0.5">
                {[1, 2, 3, 4].map((lvl) => (
                  <span
                    key={lvl}
                    className={`h-1 w-1 rounded-full ${
                      lvl <= marker.bars ? marker.barClass : "bg-[#012840]/15"
                    }`}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ScreenshotPreviewPanel({
  screenshots,
  onRemove,
}: {
  screenshots: AttachedScreenshot[];
  onRemove: (id: string) => void;
}) {
  if (screenshots.length === 0) {
    return (
      <div className="flex h-full min-h-65 flex-col items-center justify-center rounded-2xl border border-dashed border-[#012840]/15 bg-[#FFFFFF]/70 p-6 text-center">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#012840]/5 text-[#012840]/40">
          <ImageIcon className="h-5 w-5" />
        </div>
        <p className="mt-3 text-xs font-bold text-[#012840]/70">
          Attached Screenshots
        </p>
        <p className="mt-1 max-w-55 text-[11px] text-[#012840]/50">
          Any screenshots you attach to this ticket will preview here before
          submission.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] shadow-sm">
      <div className="flex items-center justify-between bg-[#012840] px-4 py-3 text-[#FFFFFF]">
        <span className="text-xs font-bold">Attached Screenshots</span>
        <span className="rounded-full bg-[#F15A3B] px-2 py-0.5 text-[10px] font-bold">
          {screenshots.length}
        </span>
      </div>

      <div className="space-y-3 p-4">
        {screenshots.map((shot) => (
          <div
            key={shot.id}
            className="overflow-hidden rounded-xl border border-[#012840]/12 bg-[#F8FAFC]"
          >
            <img
              src={shot.previewUrl}
              alt={shot.name}
              className="h-32 w-full object-cover"
            />
            <div className="flex items-center justify-between px-3 py-2">
              <span className="truncate text-xs font-semibold text-[#012840]">
                {shot.name}
              </span>
              <button
                type="button"
                onClick={() => onRemove(shot.id)}
                title="Remove screenshot"
                className="rounded-lg p-1 text-[#012840]/55 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
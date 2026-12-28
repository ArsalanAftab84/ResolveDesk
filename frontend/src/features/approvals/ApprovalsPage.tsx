/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, HandHelping, RefreshCw, XCircle } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import {
  APPROVAL_STATUS_META,
  APPROVAL_TYPE_LABELS,
  approvalsApi,
  type ApprovalStatus,
  type TicketApproval,
} from "./approvalsApis";

export function ApprovalsPage() {
  const { user } = useAuth();
  const isGlobalLead = user?.role === "super_admin" || user?.role === "it_lead";

  const [items, setItems] = useState<TicketApproval[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadApprovals() {
    setLoading(true);
    try {
      const list = await approvalsApi.list(
        statusFilter === "all" ? undefined : { status: statusFilter }
      );
      setItems(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApprovals();
    
  }, [statusFilter]);

  async function handleDecide(
    id: string,
    decision: "approved" | "rejected" | "fulfilled"
  ) {
    setBusyId(id);
    try {
      await approvalsApi.decide(id, decision, notes[id]);
      await loadApprovals();
      window.dispatchEvent(new Event("rdesk:approvals-updated"));
    } finally {
      setBusyId(null);
    }
  }

  const tabs: { key: string; label: string }[] = [
    { key: "pending", label: "Pending" },
    { key: "approved", label: "Approved" },
    { key: "fulfilled", label: "Fulfilled" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      <div className="relative overflow-hidden rounded-2xl bg-[#012840] p-5 text-[#FFFFFF] shadow-sm">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-[#F15A3B]" />
        <div className="flex flex-wrap items-center justify-between gap-4 pl-2">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#F15A3B]">
              <HandHelping className="h-3.5 w-3.5" />
              IT Operations Workflow
            </div>
            <h1 className="mt-0.5 text-xl font-extrabold">
              Assistance & Resource Approvals
            </h1>
            <p className="text-xs text-white/70">
              {isGlobalLead
                ? "Review hardware/resource approvals and L2 assistance requests from IT Support."
                : "Track status of assistance and resource requests raised from your tickets."}
            </p>
          </div>

          <button
            onClick={loadApprovals}
            className="flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[#012840]/10 p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              statusFilter === tab.key
                ? "bg-[#012840] text-[#FFFFFF]"
                : "text-[#012840] hover:bg-[#FFFFFF]/60"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#012840]/60">
          Loading requests...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#012840]/20 bg-[#FFFFFF] p-10 text-center text-sm text-[#012840]/60">
          No assistance or approval requests in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const meta = APPROVAL_STATUS_META[item.status as ApprovalStatus];
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/tickets/${item.ticket_id}`}
                        className="rounded bg-[#012840] px-2 py-0.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#F15A3B]"
                      >
                        #{item.ticket_number}
                      </Link>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${meta.className}`}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-bold text-[#F15A3B]">
                        {APPROVAL_TYPE_LABELS[item.request_type]}
                      </span>
                    </div>

                    <h2 className="text-base font-bold text-[#012840]">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#012840]/75">{item.details}</p>

                    <div className="pt-1 text-[11px] text-[#012840]/55">
                      Requested by{" "}
                      <strong className="text-[#012840]">
                        {item.requested_by_name}
                      </strong>
                      {item.estimated_cost && (
                        <>
                          {" "}
                          • Cost:{" "}
                          <strong className="text-[#012840]">
                            {item.estimated_cost}
                          </strong>
                        </>
                      )}
                      {" "}• {new Date(item.created_at).toLocaleString()}
                    </div>
                  </div>

                  {isGlobalLead &&
                    (item.status === "pending" || item.status === "approved") && (
                      <div className="flex w-full flex-col gap-2 sm:w-72">
                        <input
                          type="text"
                          value={notes[item.id] || ""}
                          onChange={(e) =>
                            setNotes((prev) => ({
                              ...prev,
                              [item.id]: e.target.value,
                            }))
                          }
                          placeholder="Optional decision note..."
                          className="rounded-lg border border-[#012840]/20 px-3 py-1.5 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
                        />

                        <div className="flex gap-2">
                          {item.status === "pending" ? (
                            <>
                              <button
                                disabled={busyId === item.id}
                                onClick={() => handleDecide(item.id, "approved")}
                                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                disabled={busyId === item.id}
                                onClick={() => handleDecide(item.id, "rejected")}
                                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-red-600 py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-red-700"
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          ) : (
                            <button
                              disabled={busyId === item.id}
                              onClick={() => handleDecide(item.id, "fulfilled")}
                              className="w-full rounded-lg bg-[#012840] py-1.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#F15A3B]"
                            >
                              Mark Resource Fulfilled
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                </div>

                {item.review_note && (
                  <div className="mt-3 rounded-lg bg-[#F8FAFC] px-3 py-2 text-xs text-[#012840]">
                    <strong>{item.reviewed_by_name || "IT Lead"}:</strong>{" "}
                    {item.review_note}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
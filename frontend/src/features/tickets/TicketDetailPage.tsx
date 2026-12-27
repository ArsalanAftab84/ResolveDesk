import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Send,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import type { TicketDetail, TicketStatus, User } from "../../shared/types";
import { useAuth } from "../auth/AuthContext";
import { PRIORITY_META, STATUS_META, ticketsApi } from "./ticketsApi";

export function TicketDetailPage() {
  const { ticketId } = useParams<{ ticketId: string }>();
  const { user } = useAuth();

  const isStaff =
    user?.role === "super_admin" ||
    user?.role === "it_lead" ||
    user?.role === "it_support";
  const isGlobalLead = user?.role === "super_admin" || user?.role === "it_lead";

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"progress" | "log">("progress");
  const [commentBody, setCommentBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [busy, setBusy] = useState(false);

  // Cross-Company Reassign Modal State (IT Lead / Super Admin)
  const [showReassign, setShowReassign] = useState(false);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [reassignReason, setReassignReason] = useState("");

  async function loadTicket() {
    if (!ticketId) return;
    setLoading(true);
    setError(null);
    try {
      const detail = await ticketsApi.getDetail(ticketId);
      setTicket(detail);
      if (isGlobalLead) {
        const agentList = await ticketsApi.listSupportAgents();
        setAgents(agentList);
        if (agentList.length > 0 && !selectedAgentId) {
          setSelectedAgentId(agentList[0].id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load ticket.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  async function handleAccept() {
    if (!ticket) return;
    setBusy(true);
    try {
      await ticketsApi.accept(ticket.id);
      await loadTicket();
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(nextStatus: TicketStatus) {
    if (!ticket) return;
    setBusy(true);
    try {
      await ticketsApi.updateStatus(ticket.id, nextStatus);
      await loadTicket();
    } finally {
      setBusy(false);
    }
  }

  async function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ticket || !commentBody.trim()) return;
    setBusy(true);
    try {
      await ticketsApi.addComment(ticket.id, commentBody, isStaff && isInternal);
      setCommentBody("");
      setIsInternal(false);
      await loadTicket();
    } finally {
      setBusy(false);
    }
  }

  async function handleReassignSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ticket || !selectedAgentId) return;
    setBusy(true);
    try {
      await ticketsApi.reassign(ticket.id, selectedAgentId, reassignReason);
      setShowReassign(false);
      setReassignReason("");
      await loadTicket();
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-sm text-[#012840]/60">Loading ticket...</div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="p-8">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Ticket not found."}
        </div>
        <Link
          to={isStaff ? "/tickets" : "/portal"}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F15A3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>
      </div>
    );
  }

  const statusInfo = STATUS_META[ticket.status];
  const prioInfo = PRIORITY_META[ticket.priority];

  const stepIndex =
    ticket.status === "resolved" || ticket.status === "closed"
      ? 2
      : ticket.status === "in_progress" || ticket.status === "waiting_on_user"
      ? 1
      : 0;

  return (
    <div className="mx-auto max-w-7xl p-6">
      <Link
        to={isStaff ? "/tickets" : "/portal"}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#012840]/70 hover:text-[#F15A3B]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {isStaff ? "Back to Ticket Queue" : "Back to My Portal"}
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Left Column (HaloITSM Layout) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Header + Orange SLA Box */}
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#012840] px-2.5 py-1 text-xs font-bold text-[#FFFFFF]">
                  [{ticket.ticket_number}]
                </span>
                <span
                  className={`rounded-md px-2.5 py-1 text-xs font-bold ${statusInfo.badgeClass}`}
                >
                  {statusInfo.label}
                </span>
                {ticket.is_cross_company_override && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#012840]/10 px-2 py-1 text-xs font-semibold text-[#012840]">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#F15A3B]" />
                    Cross-Company Override
                  </span>
                )}
              </div>

              <h1 className="text-2xl font-bold text-[#012840]">
                {ticket.title}
              </h1>
              <p className="text-xs font-medium text-[#012840]/60">
                {ticket.category}
              </p>
            </div>

            {/* Orange SLA Target Card */}
            <div className="min-w-57.5 rounded-xl bg-[#F15A3B] p-4 text-[#FFFFFF] shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide">
                <span>Response SLA</span>
                <Clock className="h-4 w-4" />
              </div>
              <div className="mt-1 text-lg font-extrabold uppercase">
                {ticket.priority} Priority
              </div>
              <div className="mt-2 space-y-0.5 text-[11px] text-white/90">
                <div>
                  L1 Email (15m):{" "}
                  {ticket.sla_l1_due_at
                    ? new Date(ticket.sla_l1_due_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </div>
                <div>
                  L2 WhatsApp (30m):{" "}
                  {ticket.sla_l2_due_at
                    ? new Date(ticket.sla_l2_due_at).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "—"}
                </div>
              </div>
            </div>
          </div>

          {/* 3-Step Visual Progress Bar (Triage -> In Progress -> Resolved) */}
          <div className="grid grid-cols-3 gap-2">
            {["Triage / Pending", "In Progress", "Resolved"].map((label, idx) => (
              <div
                key={label}
                className={`rounded-xl px-4 py-3 text-center text-xs font-bold ${
                  idx < stepIndex
                    ? "bg-[#012840] text-[#FFFFFF]"
                    : idx === stepIndex
                    ? "bg-[#F15A3B] text-[#FFFFFF]"
                    : "bg-[#012840]/10 text-[#012840]/50"
                }`}
              >
                {idx + 1}. {label}
              </div>
            ))}
          </div>

          {/* Staff Action Bar (Hidden from Employees) */}
          {isStaff && (
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#012840]/10 bg-[#F8FAFC] p-4">
              {(ticket.status === "pending_acceptance" ||
                ticket.status === "escalated_l1" ||
                ticket.status === "escalated_l2") && (
                <button
                  onClick={handleAccept}
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Accept Ticket
                </button>
              )}

              <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-[#012840]">
                  Status:
                </label>
                <select
                  value={ticket.status}
                  disabled={busy}
                  onChange={(e) =>
                    handleStatusChange(e.target.value as TicketStatus)
                  }
                  className="rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#012840]"
                >
                  <option value="pending_acceptance">Pending Acceptance</option>
                  <option value="in_progress">In Progress</option>
                  <option value="waiting_on_user">Waiting on User</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              {isGlobalLead && (
                <button
                  onClick={() => setShowReassign(true)}
                  className="ml-auto flex items-center gap-1.5 rounded-lg bg-[#012840] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#012840]/90"
                >
                  <UserCheck className="h-4 w-4 text-[#F15A3B]" />
                  Reassign (Cross-Company Override)
                </button>
              )}
            </div>
          )}

          {/* Tabs: Progress & Conversation vs Audit Log */}
          <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm">
            <div className="mb-5 flex gap-6 border-b border-[#012840]/10">
              <button
                onClick={() => setActiveTab("progress")}
                className={`pb-3 text-sm font-bold transition ${
                  activeTab === "progress"
                    ? "border-b-2 border-[#F15A3B] text-[#012840]"
                    : "text-[#012840]/50 hover:text-[#012840]"
                }`}
              >
                Progress & Replies ({ticket.comments.length})
              </button>
              <button
                onClick={() => setActiveTab("log")}
                className={`pb-3 text-sm font-bold transition ${
                  activeTab === "log"
                    ? "border-b-2 border-[#F15A3B] text-[#012840]"
                    : "text-[#012840]/50 hover:text-[#012840]"
                }`}
              >
                Audit Log ({ticket.events.length})
              </button>
            </div>

            {activeTab === "progress" ? (
              <div className="space-y-4">
                {/* Original Ticket Description */}
                <div className="rounded-xl border border-[#012840]/10 bg-[#F8FAFC] p-4">
                  <div className="mb-1 flex items-center justify-between text-xs text-[#012840]/60">
                    <span className="font-bold text-[#012840]">
                      Initial Report
                    </span>
                    <span>{new Date(ticket.created_at).toLocaleString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-[#012840]">
                    {ticket.description}
                  </p>
                </div>

                {/* Comment Thread */}
                {ticket.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-4 ${
                      c.is_internal
                        ? "border-amber-300 bg-amber-50"
                        : "border-[#012840]/10 bg-[#FFFFFF]"
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-[#012840]">
                        {c.is_internal && (
                          <Lock className="h-3.5 w-3.5 text-amber-700" />
                        )}
                        {c.is_internal ? "Internal IT Note" : "Reply"}
                      </span>
                      <span className="text-[#012840]/55">
                        {new Date(c.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-[#012840]">
                      {c.body}
                    </p>
                  </div>
                ))}

                {/* Reply Composer */}
                <form
                  onSubmit={handleCommentSubmit}
                  className="space-y-3 border-t border-[#012840]/10 pt-4"
                >
                  <textarea
                    rows={3}
                    required
                    value={commentBody}
                    onChange={(e) => setCommentBody(e.target.value)}
                    placeholder={
                      isInternal
                        ? "Write a private IT-only note..."
                        : "Write a reply..."
                    }
                    className="w-full rounded-xl border border-[#012840]/20 p-3 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
                  />
                  <div className="flex items-center justify-between">
                    {isStaff ? (
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#012840]">
                        <input
                          type="checkbox"
                          checked={isInternal}
                          onChange={(e) => setIsInternal(e.target.checked)}
                          className="accent-[#F15A3B]"
                        />
                        Internal IT Note (hidden from employee)
                      </label>
                    ) : (
                      <span />
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="flex items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d] disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {isInternal ? "Save Internal Note" : "Send Reply"}
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="space-y-3">
                {ticket.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between rounded-lg border border-[#012840]/10 bg-[#F8FAFC] px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-bold uppercase text-[#012840]">
                        {ev.event_type.replaceAll("_", " ")}
                      </div>
                      {Object.keys(ev.metadata_json || {}).length > 0 && (
                        <div className="mt-1 font-mono text-[11px] text-[#012840]/65">
                          {JSON.stringify(ev.metadata_json)}
                        </div>
                      )}
                    </div>
                    <span className="shrink-0 text-[#012840]/55">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Info Sidebar (HaloITSM Style) */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm">
            <h2 className="border-b border-[#012840]/10 pb-3 text-sm font-bold text-[#012840]">
              Ticket Information
            </h2>

            <dl className="mt-4 space-y-4 text-xs">
              <div>
                <dt className="text-[#012840]/55">Date Reported</dt>
                <dd className="mt-0.5 font-semibold text-[#012840]">
                  {new Date(ticket.created_at).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-[#012840]/55">Category</dt>
                <dd className="mt-0.5 font-semibold text-[#012840]">
                  {ticket.category}
                </dd>
              </div>
              <div>
                <dt className="text-[#012840]/55">Priority</dt>
                <dd className="mt-1">
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${prioInfo.className}`}
                  >
                    {prioInfo.label}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-[#012840]/55">Accepted At</dt>
                <dd className="mt-0.5 font-semibold text-[#012840]">
                  {ticket.accepted_at
                    ? new Date(ticket.accepted_at).toLocaleString()
                    : "Awaiting IT Acceptance"}
                </dd>
              </div>
              <div>
                <dt className="text-[#012840]/55">Resolved At</dt>
                <dd className="mt-0.5 font-semibold text-[#012840]">
                  {ticket.resolved_at
                    ? new Date(ticket.resolved_at).toLocaleString()
                    : "Not yet resolved"}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* IT Lead Cross-Company Reassignment Modal */}
      {showReassign && isGlobalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#012840]/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#012840]/10 pb-3">
              <h3 className="text-base font-bold text-[#012840]">
                Reassign Ticket ({ticket.ticket_number})
              </h3>
              <button
                onClick={() => setShowReassign(false)}
                className="text-[#012840]/60 hover:text-[#012840]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleReassignSubmit} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#012840]">
                  Select IT Support Agent / Lead
                </label>
                <select
                  value={selectedAgentId}
                  onChange={(e) => setSelectedAgentId(e.target.value)}
                  className="w-full rounded-lg border border-[#012840]/20 px-3 py-2.5 text-sm text-[#012840]"
                >
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.full_name} ({a.role}) — {a.email}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-[#012840]">
                  Override Reason
                </label>
                <input
                  type="text"
                  value={reassignReason}
                  onChange={(e) => setReassignReason(e.target.value)}
                  placeholder="e.g., Company Alpha agent unavailable"
                  className="w-full rounded-lg border border-[#012840]/20 px-3 py-2.5 text-sm text-[#012840]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReassign(false)}
                  className="rounded-lg border border-[#012840]/20 px-4 py-2 text-xs font-semibold text-[#012840]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
                >
                  {busy ? "Reassigning..." : "Confirm Reassignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
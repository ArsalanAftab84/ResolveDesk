/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  HandHelping,
  Lock,
  PauseCircle,
  PlayCircle,
  Send,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import type { TicketDetail, TicketStatus, User } from "../../shared/types";
import { useAuth } from "../auth/AuthContext";
import {
  APPROVAL_STATUS_META,
  APPROVAL_TYPE_LABELS,
  approvalsApi,
  type TicketApproval,
} from "../approvals/approvalsApis";
import { RequestAssistanceModal } from "../approvals/RequestAssistanceModal";
import { SlaTimer } from "./SlaTimer";
import { TicketStageBar } from "./TicketStageBar";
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
  const [approvals, setApprovals] = useState<TicketApproval[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"progress" | "assistance" | "log">(
    "progress"
  );
  const [commentBody, setCommentBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [busy, setBusy] = useState(false);

  const [showAssistModal, setShowAssistModal] = useState(false);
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

      if (isStaff) {
        const reqs = await approvalsApi.list({ ticket_id: ticketId });
        setApprovals(reqs);
      }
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
    loadTicket();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticketId]);

  async function runAction(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      await loadTicket();
    } finally {
      setBusy(false);
    }
  }

  async function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ticket || !commentBody.trim()) return;
    await runAction(async () => {
      await ticketsApi.addComment(ticket.id, commentBody, isStaff && isInternal);
      setCommentBody("");
      setIsInternal(false);
    });
  }

  async function handleReassignSubmit(e: FormEvent) {
    e.preventDefault();
    if (!ticket || !selectedAgentId) return;
    await runAction(async () => {
      await ticketsApi.reassign(ticket.id, selectedAgentId, reassignReason);
      setShowReassign(false);
      setReassignReason("");
    });
  }

  if (loading) {
    return <div className="p-8 text-sm text-[#012840]/60">Loading ticket...</div>;
  }

  if (error || !ticket) {
    return (
      <div className="p-8">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Ticket not found."}
        </div>
        <Link
          to={isStaff ? "/tickets" : "/my-tickets"}
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F15A3B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>
      </div>
    );
  }

  const statusInfo = STATUS_META[ticket.status];
  const prioInfo = PRIORITY_META[ticket.priority];
  const isUnaccepted =
    ticket.status === "pending_acceptance" ||
    ticket.status === "escalated_l1" ||
    ticket.status === "escalated_l2";

  return (
    <div className="mx-auto max-w-7xl p-6">
      <Link
        to={isStaff ? "/tickets" : "/my-tickets"}
        className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#012840]/70 hover:text-[#F15A3B]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {isStaff ? "Back to Ticket Queue" : "Back to My Tickets"}
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-5 lg:col-span-8">
          {/* Header + Orange SLA Box */}
          <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#012840]/12 bg-[#FFFFFF] p-6 shadow-sm">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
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

              <h1 className="text-2xl font-bold text-[#012840]">{ticket.title}</h1>
              <p className="text-xs font-medium text-[#012840]/60">
                {ticket.category}
              </p>
            </div>

            <div className="min-w-[235px] rounded-xl bg-[#F15A3B] p-4 text-[#FFFFFF] shadow-sm">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide">
                <span>Incident SLA</span>
                <Clock className="h-4 w-4" />
              </div>
              <div className="mt-1 text-base font-extrabold uppercase">
                {ticket.priority} Priority
              </div>
              <div className="mt-2 inline-block rounded-lg bg-[#FFFFFF] px-1 py-0.5">
                <SlaTimer
                  status={ticket.status}
                  slaL1DueAt={ticket.sla_l1_due_at}
                  slaL2DueAt={ticket.sla_l2_due_at}
                  acceptedAt={ticket.accepted_at}
                />
              </div>
            </div>
          </div>

          {/* HaloITSM-Style Connected Chevron Workflow Bar */}
          <TicketStageBar
            status={ticket.status}
            createdAt={ticket.created_at}
            acceptedAt={ticket.accepted_at}
            resolvedAt={ticket.resolved_at}
          />

          {/* Strict Stage-Gated Staff Action Bar (No Free-Jump Status Dropdown) */}
          {isStaff && (
            <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#012840]/12 bg-[#FFFFFF] p-4 shadow-xs">
              {isUnaccepted && (
                <button
                  onClick={() => runAction(() => ticketsApi.accept(ticket.id))}
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Accept Ticket
                </button>
              )}

              {ticket.status === "in_progress" && (
                <>
                  <button
                    onClick={() =>
                      runAction(() =>
                        ticketsApi.updateStatus(ticket.id, "resolved")
                      )
                    }
                    disabled={busy}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Resolved
                  </button>
                  <button
                    onClick={() =>
                      runAction(() =>
                        ticketsApi.updateStatus(ticket.id, "waiting_on_user")
                      )
                    }
                    disabled={busy}
                    className="flex items-center gap-1.5 rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3.5 py-2 text-xs font-bold text-[#012840] hover:border-[#F15A3B]"
                  >
                    <PauseCircle className="h-4 w-4 text-amber-500" />
                    Waiting on User
                  </button>
                </>
              )}

              {ticket.status === "waiting_on_user" && (
                <>
                  <button
                    onClick={() =>
                      runAction(() =>
                        ticketsApi.updateStatus(ticket.id, "in_progress")
                      )
                    }
                    disabled={busy}
                    className="flex items-center gap-1.5 rounded-lg bg-[#012840] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#012840]/90"
                  >
                    <PlayCircle className="h-4 w-4 text-[#F15A3B]" />
                    Resume Work
                  </button>
                  <button
                    onClick={() =>
                      runAction(() =>
                        ticketsApi.updateStatus(ticket.id, "resolved")
                      )
                    }
                    disabled={busy}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Mark Resolved
                  </button>
                </>
              )}

              {ticket.status === "resolved" && (
                <button
                  onClick={() =>
                    runAction(() => ticketsApi.updateStatus(ticket.id, "closed"))
                  }
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-lg bg-[#012840] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#012840]/90"
                >
                  Close Ticket
                </button>
              )}

              {/* Popup Trigger for Request Assistance / Resource Approval */}
              {ticket.status !== "closed" && (
                <button
                  type="button"
                  onClick={() => setShowAssistModal(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-[#F15A3B]/40 bg-[#F15A3B]/10 px-3.5 py-2 text-xs font-bold text-[#F15A3B] hover:bg-[#F15A3B] hover:text-[#FFFFFF]"
                >
                  <HandHelping className="h-4 w-4" />
                  Request Assistance
                </button>
              )}

              {isGlobalLead && (
                <button
                  type="button"
                  onClick={() => setShowReassign(true)}
                  className="ml-auto flex items-center gap-1.5 rounded-lg bg-[#012840] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#012840]/90"
                >
                  <UserCheck className="h-4 w-4 text-[#F15A3B]" />
                  Reassign
                </button>
              )}
            </div>
          )}

          {/* Tabs Card */}
          <div className="rounded-2xl border border-[#012840]/12 bg-[#FFFFFF] p-6 shadow-sm">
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

              {isStaff && (
                <button
                  onClick={() => setActiveTab("assistance")}
                  className={`pb-3 text-sm font-bold transition ${
                    activeTab === "assistance"
                      ? "border-b-2 border-[#F15A3B] text-[#012840]"
                      : "text-[#012840]/50 hover:text-[#012840]"
                  }`}
                >
                  Assistance & Approvals ({approvals.length})
                </button>
              )}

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

            {activeTab === "progress" && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#012840]/10 bg-[#F8FAFC] p-4">
                  <div className="mb-1 flex items-center justify-between text-xs text-[#012840]/60">
                    <span className="font-bold text-[#012840]">Initial Report</span>
                    <span>{new Date(ticket.created_at).toLocaleString()}</span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm text-[#012840]">
                    {ticket.description}
                  </p>
                </div>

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
                        {c.author_name || "Participant"}
                        {c.is_internal && (
                          <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] text-amber-900">
                            Internal Note
                          </span>
                        )}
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
            )}

            {activeTab === "assistance" && isStaff && (
              <div className="space-y-3">
                {approvals.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#012840]/20 bg-[#F8FAFC] p-6 text-center text-xs text-[#012840]/60">
                    No assistance or approval requests yet. Click{" "}
                    <strong className="text-[#F15A3B]">Request Assistance</strong>{" "}
                    above to raise one.
                  </div>
                ) : (
                  approvals.map((item) => {
                    const meta = APPROVAL_STATUS_META[item.status];
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-[#012840]/12 bg-[#F8FAFC] p-4 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#F15A3B]">
                            {APPROVAL_TYPE_LABELS[item.request_type]}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${meta.className}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-bold text-[#012840]">
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-[#012840]/75">{item.details}</p>
                        <div className="mt-2 text-[11px] text-[#012840]/55">
                          Requested by <strong>{item.requested_by_name}</strong>
                          {item.estimated_cost && ` • Est. ${item.estimated_cost}`}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === "log" && (
              <div className="space-y-2.5">
                {ticket.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-[#012840]/10 bg-[#F8FAFC] px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-bold uppercase tracking-wide text-[#012840]">
                        {ev.event_type.replaceAll("_", " ")}
                      </div>
                      <p className="mt-0.5 text-[#012840]/80">
                        {ev.summary ||
                          `${ev.actor_name || "System"} updated this ticket.`}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-[#012840]/55">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clean Right Sidebar (HaloITSM Style — Ticket Information Only) */}
        <div className="lg:col-span-4">
          <div className="rounded-2xl border border-[#012840]/12 bg-[#FFFFFF] p-6 shadow-sm">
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

      {/* Popup Modal: Request Assistance / Resource Approval */}
      {showAssistModal && isStaff && (
        <RequestAssistanceModal
          ticketId={ticket.id}
          ticketNumber={ticket.ticket_number}
          onClose={() => setShowAssistModal(false)}
          onCreated={async () => {
            await loadTicket();
            setActiveTab("assistance");
          }}
        />
      )}

      {/* Popup Modal: Cross-Company Reassignment (IT Lead / Super Admin) */}
      {showReassign && isGlobalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#012840]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl bg-[#FFFFFF] p-6 shadow-2xl">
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
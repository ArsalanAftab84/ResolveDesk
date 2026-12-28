/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState, type FormEvent } from "react";
import { Check, HandHelping, Plus, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import {
  APPROVAL_STATUS_META,
  APPROVAL_TYPE_LABELS,
  approvalsApi,
  type ApprovalType,
  type TicketApproval,
} from "./approvalsApis";

export function TicketApprovalsPanel({ ticketId }: { ticketId: string }) {
  const { user } = useAuth();
  const isGlobalLead = user?.role === "super_admin" || user?.role === "it_lead";

  const [items, setItems] = useState<TicketApproval[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [requestType, setRequestType] = useState<ApprovalType>("resource");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadApprovals() {
    const list = await approvalsApi.list({ ticket_id: ticketId });
    setItems(list);
  }

  useEffect(() => {
    loadApprovals();
  }, [ticketId]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await approvalsApi.create({
        ticket_id: ticketId,
        request_type: requestType,
        title,
        details,
        estimated_cost: estimatedCost || undefined,
      });
      setTitle("");
      setDetails("");
      setEstimatedCost("");
      setShowForm(false);
      await loadApprovals();
      window.dispatchEvent(new Event("rdesk:approvals-updated"));
    } finally {
      setBusy(false);
    }
  }

  async function handleQuickDecision(
    id: string,
    status: "approved" | "rejected" | "fulfilled"
  ) {
    setBusy(true);
    try {
      await approvalsApi.decide(id, status);
      await loadApprovals();
      window.dispatchEvent(new Event("rdesk:approvals-updated"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-[#012840]/10 pb-3">
        <div className="flex items-center gap-2">
          <HandHelping className="h-4 w-4 text-[#F15A3B]" />
          <h3 className="text-sm font-bold text-[#012840]">
            Assistance & Approvals ({items.length})
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="flex items-center gap-1 rounded-lg bg-[#012840] px-2.5 py-1.5 text-[11px] font-bold text-[#FFFFFF] hover:bg-[#F15A3B]"
        >
          <Plus className="h-3.5 w-3.5" />
          Request
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mt-3 space-y-2.5 rounded-xl border border-[#F15A3B]/30 bg-[#F15A3B]/5 p-3.5"
        >
          <select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as ApprovalType)}
            className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-2.5 py-1.5 text-xs font-semibold text-[#012840]"
          >
            <option value="resource">Resource / Hardware Provisioning</option>
            <option value="approval">IT Lead Approval Required</option>
            <option value="assistance">Need L2 Technical Assistance</option>
          </select>

          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Approve replacement wireless mouse"
            className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
          />

          <textarea
            required
            minLength={3}
            rows={2}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Reason, item specs, or help needed..."
            className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
          />

          <input
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="Estimated cost (optional)"
            className="w-full rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-1.5 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-1 text-[11px] font-bold text-[#012840]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#F15A3B] px-3.5 py-1 text-[11px] font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
            >
              {busy ? "Sending..." : "Submit Request"}
            </button>
          </div>
        </form>
      )}

      <div className="mt-3 space-y-2.5">
        {items.length === 0 ? (
          <p className="text-xs text-[#012840]/55">
            No assistance or resource approvals requested on this ticket.
          </p>
        ) : (
          items.map((item) => {
            const meta = APPROVAL_STATUS_META[item.status];
            return (
              <div
                key={item.id}
                className="rounded-xl border border-[#012840]/12 bg-[#F8FAFC] p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#F15A3B]">
                    {APPROVAL_TYPE_LABELS[item.request_type]}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${meta.className}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <div className="mt-1 font-bold text-[#012840]">{item.title}</div>
                <p className="mt-0.5 text-[11px] text-[#012840]/70">
                  {item.details}
                </p>
                {item.estimated_cost && (
                  <div className="mt-1 text-[11px] font-semibold text-[#012840]">
                    Est. Cost: {item.estimated_cost}
                  </div>
                )}
                {item.review_note && (
                  <div className="mt-1.5 rounded bg-[#FFFFFF] px-2 py-1 text-[11px] text-[#012840]">
                    <strong>Lead Note:</strong> {item.review_note}
                  </div>
                )}

                {isGlobalLead && item.status === "pending" && (
                  <div className="mt-2.5 flex gap-1.5">
                    <button
                      disabled={busy}
                      onClick={() => handleQuickDecision(item.id, "approved")}
                      className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-[#FFFFFF] hover:bg-emerald-700"
                    >
                      <Check className="h-3 w-3" /> Approve
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => handleQuickDecision(item.id, "rejected")}
                      className="flex items-center gap-1 rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-bold text-[#FFFFFF] hover:bg-red-700"
                    >
                      <X className="h-3 w-3" /> Reject
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
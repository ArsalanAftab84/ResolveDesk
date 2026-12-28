import { useState, type FormEvent } from "react";
import { HandHelping, X } from "lucide-react";
import { approvalsApi, type ApprovalType } from "./approvalsApis";

interface RequestAssistanceModalProps {
  ticketId: string;
  ticketNumber: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function RequestAssistanceModal({
  ticketId,
  ticketNumber,
  onClose,
  onCreated,
}: RequestAssistanceModalProps) {
  const [requestType, setRequestType] = useState<ApprovalType>("assistance");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await approvalsApi.create({
        ticket_id: ticketId,
        request_type: requestType,
        title: title.trim(),
        details: details.trim(),
        estimated_cost: estimatedCost.trim() || undefined,
      });
      window.dispatchEvent(new Event("rdesk:approvals-updated"));
      await onCreated();
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#012840]/65 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-[#FFFFFF] shadow-2xl">
        <div className="flex items-center justify-between bg-[#012840] px-5 py-4 text-[#FFFFFF]">
          <div className="flex items-center gap-2">
            <HandHelping className="h-4 w-4 text-[#F15A3B]" />
            <h3 className="text-sm font-bold">
              Request Assistance / Approval ({ticketNumber})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/70 hover:bg-white/10 hover:text-[#FFFFFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
              Request Type
            </label>
            <select
              value={requestType}
              onChange={(e) => setRequestType(e.target.value as ApprovalType)}
              className="w-full rounded-xl border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2 text-sm font-semibold text-[#012840] outline-none focus:border-[#F15A3B]"
            >
              <option value="assistance">Need L2 Technical Assistance</option>
              <option value="resource">Resource / Hardware Provisioning</option>
              <option value="approval">IT Lead Approval Required</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
              Subject *
            </label>
            <input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Need backup IT support or replacement keyboard"
              className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
              Details *
            </label>
            <textarea
              required
              minLength={3}
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Explain what assistance, item, or sign-off you need from IT Lead..."
              className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
            />
          </div>

          {requestType !== "assistance" && (
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-[#012840]">
                Estimated Cost (Optional)
              </label>
              <input
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
                placeholder="e.g., PKR 8,500"
                className="w-full rounded-xl border border-[#012840]/20 px-3 py-2 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#012840]/20 px-4 py-2 text-xs font-bold text-[#012840]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#F15A3B] px-5 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d] disabled:opacity-60"
            >
              {busy ? "Sending..." : "Submit Request"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
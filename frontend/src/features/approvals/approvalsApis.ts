import { apiRequest } from "../../shared/api/client";

export type ApprovalType = "resource" | "approval" | "assistance";
export type ApprovalStatus = "pending" | "approved" | "rejected" | "fulfilled";

export interface TicketApproval {
  id: string;
  ticket_id: string;
  company_id: string;
  requested_by_id: string;
  reviewed_by_id: string | null;
  request_type: ApprovalType;
  title: string;
  details: string;
  estimated_cost: string | null;
  status: ApprovalStatus;
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  ticket_number: string;
  requested_by_name: string;
  reviewed_by_name: string | null;
}

export const APPROVAL_STATUS_META: Record<
  ApprovalStatus,
  { label: string; className: string }
> = {
  pending: { label: "Pending", className: "bg-[#F15A3B] text-[#FFFFFF]" },
  approved: { label: "Approved", className: "bg-emerald-600 text-[#FFFFFF]" },
  rejected: { label: "Rejected", className: "bg-red-600 text-[#FFFFFF]" },
  fulfilled: { label: "Fulfilled", className: "bg-[#012840] text-[#FFFFFF]" },
};

export const APPROVAL_TYPE_LABELS: Record<ApprovalType, string> = {
  resource: "Resource / Hardware",
  approval: "IT Lead Approval",
  assistance: "L2 Assistance",
};

export const approvalsApi = {
  list: (params?: { ticket_id?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.ticket_id) qs.set("ticket_id", params.ticket_id);
    if (params?.status) qs.set("status", params.status);
    const query = qs.toString();
    return apiRequest<TicketApproval[]>(`/approvals${query ? `?${query}` : ""}`);
  },

  create: (payload: {
    ticket_id: string;
    request_type: ApprovalType;
    title: string;
    details: string;
    estimated_cost?: string;
  }) =>
    apiRequest<TicketApproval>("/approvals", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  decide: (
    approvalId: string,
    status: "approved" | "rejected" | "fulfilled",
    review_note?: string
  ) =>
    apiRequest<TicketApproval>(`/approvals/${approvalId}/decision`, {
      method: "PATCH",
      body: JSON.stringify({ status, review_note: review_note || null }),
    }),
};
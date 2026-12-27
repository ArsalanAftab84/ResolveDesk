import { apiRequest } from "../../shared/api/client";
import type {
  Company,
  Ticket,
  TicketComment,
  TicketDetail,
  TicketPriority,
  TicketStatus,
  User,
} from "../../shared/types";

export interface CreateTicketPayload {
  title: string;
  description: string;
  category: string;
  priority: TicketPriority;
}

export const ticketsApi = {
  list: (params?: { company_id?: string; status?: string; priority?: string }) => {
    const query = new URLSearchParams();
    if (params?.company_id) query.set("company_id", params.company_id);
    if (params?.status) query.set("status", params.status);
    if (params?.priority) query.set("priority", params.priority);
    const qs = query.toString();
    return apiRequest<Ticket[]>(`/tickets${qs ? `?${qs}` : ""}`);
  },

  getDetail: (ticketId: string) =>
    apiRequest<TicketDetail>(`/tickets/${ticketId}`),

  create: (payload: CreateTicketPayload) =>
    apiRequest<Ticket>("/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  accept: (ticketId: string) =>
    apiRequest<Ticket>(`/tickets/${ticketId}/accept`, {
      method: "POST",
    }),

  updateStatus: (ticketId: string, status: TicketStatus) =>
    apiRequest<Ticket>(`/tickets/${ticketId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  reassign: (ticketId: string, assigned_to_id: string, reason?: string) =>
    apiRequest<Ticket>(`/tickets/${ticketId}/reassign`, {
      method: "POST",
      body: JSON.stringify({ assigned_to_id, reason: reason || null }),
    }),

  addComment: (ticketId: string, body: string, is_internal = false) =>
    apiRequest<TicketComment>(`/tickets/${ticketId}/comments`, {
      method: "POST",
      body: JSON.stringify({ body, is_internal }),
    }),

  listCompanies: () => apiRequest<Company[]>("/companies"),

  listSupportAgents: () => apiRequest<User[]>("/support-agents"),
};

export const STATUS_META: Record<
  TicketStatus,
  { label: string; badgeClass: string }
> = {
  pending_acceptance: {
    label: "Pending",
    badgeClass: "bg-[#F15A3B] text-[#FFFFFF]",
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-[#012840] text-[#FFFFFF]",
  },
  escalated_l1: {
    label: "Escalated L1 (15m)",
    badgeClass: "bg-[#F15A3B] text-[#FFFFFF]",
  },
  escalated_l2: {
    label: "Escalated L2 (30m)",
    badgeClass: "bg-red-600 text-[#FFFFFF]",
  },
  waiting_on_user: {
    label: "Waiting on User",
    badgeClass: "bg-amber-500 text-[#FFFFFF]",
  },
  resolved: {
    label: "Resolved",
    badgeClass: "bg-emerald-600 text-[#FFFFFF]",
  },
  closed: {
    label: "Closed",
    badgeClass: "bg-slate-500 text-[#FFFFFF]",
  },
};

export const PRIORITY_META: Record<
  TicketPriority,
  { label: string; className: string }
> = {
  low: { label: "Low", className: "text-slate-600 bg-slate-100" },
  medium: { label: "Medium", className: "text-[#012840] bg-[#012840]/10" },
  high: { label: "High", className: "text-[#F15A3B] bg-[#F15A3B]/10" },
  critical: { label: "Critical", className: "text-red-700 bg-red-100 font-bold" },
};
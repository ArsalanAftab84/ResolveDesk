export type UserRole = "super_admin" | "it_lead" | "it_support" | "employee";

export type TicketStatus =
  | "pending_acceptance"
  | "in_progress"
  | "escalated_l1"
  | "escalated_l2"
  | "waiting_on_user"
  | "resolved"
  | "closed";

export type TicketPriority = "low" | "medium" | "high" | "critical";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  company_id: string | null;
  department_id: string | null;
  whatsapp_number: string | null;
  is_active: boolean;
  created_at: string;
}

export interface TokenPairResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface Company {
  id: string;
  name: string;
  code: string;
  email_domain: string | null;
  sla_l1_minutes: number;
  sla_l2_minutes: number;
  is_active: boolean;
  created_at: string;
}

export interface Department {
  id: string;
  company_id: string;
  name: string;
  is_active: boolean;
  created_at: string;
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface TicketEvent {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  event_type: string;
  metadata_json: Record<string, unknown>;
  created_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  title: string;
  description: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  company_id: string;
  department_id: string | null;
  requester_id: string;
  assigned_to_id: string | null;
  is_cross_company_override: boolean;
  sla_l1_due_at: string | null;
  sla_l2_due_at: string | null;
  accepted_at: string | null;
  first_response_at: string | null;
  l1_escalated_at: string | null;
  l2_whatsapp_sent_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TicketDetail extends Ticket {
  comments: TicketComment[];
  events: TicketEvent[];
}

export interface TicketComment {
  id: string;
  ticket_id: string;
  author_id: string;
  author_name?: string | null;
  body: string;
  is_internal: boolean;
  created_at: string;
}

export interface TicketEvent {
  id: string;
  ticket_id: string;
  actor_id: string | null;
  actor_name?: string | null;
  event_type: string;
  summary?: string | null;
  metadata_json: Record<string, unknown>;
  created_at: string;
}
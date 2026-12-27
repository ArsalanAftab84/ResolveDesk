/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  Ticket as TicketIcon,
  Users,
} from "lucide-react";
import type { Company, Ticket, User } from "../../shared/types";
import { PRIORITY_META, STATUS_META, ticketsApi } from "../tickets/ticketsApi";

export function DashboardPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    try {
      const [ticketList, companyList, agentList] = await Promise.all([
        ticketsApi.list(),
        ticketsApi.listCompanies(),
        ticketsApi.listSupportAgents(),
      ]);
      setTickets(ticketList);
      setCompanies(companyList);
      setAgents(agentList);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const pending = tickets.filter(
      (t) => t.status === "pending_acceptance"
    ).length;
    const escalated = tickets.filter(
      (t) => t.status === "escalated_l1" || t.status === "escalated_l2"
    ).length;
    const inProgress = tickets.filter(
      (t) => t.status === "in_progress" || t.status === "waiting_on_user"
    ).length;
    const resolved = tickets.filter(
      (t) => t.status === "resolved" || t.status === "closed"
    ).length;
    return {
      total: tickets.length,
      pending,
      escalated,
      inProgress,
      resolved,
    };
  }, [tickets]);

  const urgentTickets = useMemo(
    () =>
      tickets
        .filter(
          (t) =>
            t.status === "escalated_l2" ||
            t.status === "escalated_l1" ||
            t.status === "pending_acceptance"
        )
        .slice(0, 6),
    [tickets]
  );

  const companyNameById = useMemo(() => {
    const map: Record<string, string> = {};
    companies.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [companies]);

  const companyBreakdown = useMemo(() => {
    return companies.map((company) => {
      const compTickets = tickets.filter((t) => t.company_id === company.id);
      const open = compTickets.filter(
        (t) => t.status !== "resolved" && t.status !== "closed"
      ).length;
      const escalated = compTickets.filter(
        (t) => t.status === "escalated_l1" || t.status === "escalated_l2"
      ).length;
      return {
        company,
        total: compTickets.length,
        open,
        escalated,
      };
    });
  }, [companies, tickets]);

  const agentWorkload = useMemo(() => {
    return agents.map((agent) => {
      const activeCount = tickets.filter(
        (t) =>
          t.assigned_to_id === agent.id &&
          t.status !== "resolved" &&
          t.status !== "closed"
      ).length;
      const overrides = tickets.filter(
        (t) =>
          t.assigned_to_id === agent.id &&
          t.is_cross_company_override &&
          t.status !== "resolved" &&
          t.status !== "closed"
      ).length;
      return { agent, activeCount, overrides };
    });
  }, [agents, tickets]);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-[#F15A3B]">
            Global IT Command Center
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#012840]">
            Multi-Company SLA & Operations Overview
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={loadDashboard}
            className="flex items-center gap-1.5 rounded-lg border border-[#012840]/15 bg-[#FFFFFF] px-3.5 py-2 text-xs font-semibold text-[#012840] hover:border-[#F15A3B]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <Link
            to="/tickets"
            className="flex items-center gap-1.5 rounded-lg bg-[#F15A3B] px-4 py-2 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
          >
            Open Full Queue
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#012840]/60">
            <span>TOTAL TICKETS</span>
            <TicketIcon className="h-4 w-4 text-[#012840]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#012840]">
            {stats.total}
          </div>
          <div className="mt-1 text-xs text-[#012840]/55">
            Across {companies.length} active companies
          </div>
        </div>

        <div className="rounded-2xl border border-[#F15A3B]/30 bg-[#F15A3B]/5 p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#F15A3B]">
            <span>PENDING ACCEPTANCE</span>
            <Clock className="h-4 w-4 text-[#F15A3B]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#012840]">
            {stats.pending}
          </div>
          <div className="mt-1 text-xs text-[#012840]/60">
            15-min email SLA clock active
          </div>
        </div>

        <div className="rounded-2xl bg-[#012840] p-5 text-[#FFFFFF] shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#F15A3B]">
            <span>SLA ESCALATED (L1/L2)</span>
            <AlertTriangle className="h-4 w-4 text-[#F15A3B]" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#FFFFFF]">
            {stats.escalated}
          </div>
          <div className="mt-1 text-xs text-white/70">
            Requires IT Lead review or override
          </div>
        </div>

        <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-[#012840]/60">
            <span>RESOLVED / CLOSED</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-extrabold text-[#012840]">
            {stats.resolved}
          </div>
          <div className="mt-1 text-xs text-[#012840]/55">
            {stats.inProgress} currently in progress
          </div>
        </div>
      </div>

      {/* Main Split: Urgent Attention + Company Health */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Urgent / Pending Tickets */}
        <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#012840]">
                Attention Required (Pending & Escalated)
              </h2>
              <p className="text-xs text-[#012840]/55">
                Click any ticket to accept or execute a Cross-Company Override
              </p>
            </div>
            <Link
              to="/tickets"
              className="text-xs font-semibold text-[#F15A3B] hover:underline"
            >
              View All
            </Link>
          </div>

          {urgentTickets.length === 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] p-8 text-center text-sm text-[#012840]/60">
              All clear — no pending or escalated tickets right now.
            </div>
          ) : (
            <div className="space-y-3">
              {urgentTickets.map((ticket) => {
                const statusInfo = STATUS_META[ticket.status];
                const prioInfo = PRIORITY_META[ticket.priority];
                return (
                  <Link
                    key={ticket.id}
                    to={`/tickets/${ticket.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#012840]/10 p-3.5 transition hover:border-[#F15A3B]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#012840]">
                          #{ticket.ticket_number}
                        </span>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${prioInfo.className}`}
                        >
                          {prioInfo.label}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-sm font-bold text-[#012840]">
                        {ticket.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#012840]/55">
                        {companyNameById[ticket.company_id] || "Company"} •{" "}
                        {ticket.category}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-[#012840]/40" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Column: Company Breakdown + Support Workload */}
        <div className="space-y-6 lg:col-span-5">
          {/* Company Breakdown */}
          <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#012840]">
                <Building2 className="h-4 w-4 text-[#F15A3B]" />
                Companies Queue Health
              </h2>
              <Link
                to="/organizations"
                className="text-xs font-semibold text-[#F15A3B] hover:underline"
              >
                Manage
              </Link>
            </div>

            <div className="space-y-2.5">
              {companyBreakdown.map(({ company, total, open, escalated }) => (
                <div
                  key={company.id}
                  className="flex items-center justify-between rounded-xl border border-[#012840]/10 bg-[#F8FAFC] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#012840]">{company.name}</div>
                    <div className="text-[11px] text-[#012840]/55">
                      Code: {company.code} • SLA {company.sla_l1_minutes}m /{" "}
                      {company.sla_l2_minutes}m
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-right">
                    <span className="rounded bg-[#012840]/10 px-2 py-1 font-bold text-[#012840]">
                      {open} Open / {total}
                    </span>
                    {escalated > 0 && (
                      <span className="rounded bg-[#F15A3B] px-2 py-1 font-bold text-[#FFFFFF]">
                        {escalated} Esc
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* IT Support Team Workload */}
          <div className="rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-[#012840]">
              <Users className="h-4 w-4 text-[#F15A3B]" />
              IT Team Active Workload
            </h2>

            <div className="space-y-2.5">
              {agentWorkload.map(({ agent, activeCount, overrides }) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between rounded-xl border border-[#012840]/10 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#012840]">
                      {agent.full_name}
                    </div>
                    <div className="text-[11px] text-[#012840]/55">
                      {agent.company_id
                        ? companyNameById[agent.company_id] || "Assigned Company"
                        : "Global IT Lead"}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {overrides > 0 && (
                      <span className="inline-flex items-center gap-1 rounded bg-[#012840] px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                        <ShieldAlert className="h-3 w-3 text-[#F15A3B]" />
                        {overrides} Override
                      </span>
                    )}
                    <span className="rounded-lg bg-[#F15A3B]/10 px-2.5 py-1 font-bold text-[#F15A3B]">
                      {activeCount} active
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
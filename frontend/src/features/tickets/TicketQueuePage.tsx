import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, RefreshCw, ShieldAlert } from "lucide-react";
import type { Company, Ticket, TicketStatus } from "../../shared/types";
import { useAuth } from "../auth/AuthContext";
import { PRIORITY_META, STATUS_META, ticketsApi } from "./ticketsApi";

type QueueTab = "all" | "pending" | "escalated" | "in_progress" | "resolved";

export function TicketQueuePage() {
  const { user } = useAuth();
  const isGlobal = user?.role === "super_admin" || user?.role === "it_lead";

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [queueTab, setQueueTab] = useState<QueueTab>("all");
  const [selectedCompany, setSelectedCompany] = useState<string>("all");
  const [selectedPriority, setSelectedPriority] = useState<string>("all");
  const [search, setSearch] = useState("");

  async function loadData() {
    setLoading(true);
    try {
      const [ticketList, companyList] = await Promise.all([
        ticketsApi.list(),
        ticketsApi.listCompanies(),
      ]);
      setTickets(ticketList);
      setCompanies(companyList);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, []);

  const companyNameById = useMemo(() => {
    const map: Record<string, string> = {};
    companies.forEach((c) => {
      map[c.id] = c.name;
    });
    return map;
  }, [companies]);

  const counts = useMemo(() => {
    return {
      all: tickets.length,
      pending: tickets.filter((t) => t.status === "pending_acceptance").length,
      escalated: tickets.filter(
        (t) => t.status === "escalated_l1" || t.status === "escalated_l2"
      ).length,
      in_progress: tickets.filter((t) => t.status === "in_progress").length,
      resolved: tickets.filter(
        (t) => t.status === "resolved" || t.status === "closed"
      ).length,
    };
  }, [tickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      if (queueTab === "pending" && t.status !== "pending_acceptance")
        return false;
      if (
        queueTab === "escalated" &&
        t.status !== "escalated_l1" &&
        t.status !== "escalated_l2"
      )
        return false;
      if (queueTab === "in_progress" && t.status !== "in_progress")
        return false;
      if (
        queueTab === "resolved" &&
        t.status !== "resolved" &&
        t.status !== "closed"
      )
        return false;

      if (selectedCompany !== "all" && t.company_id !== selectedCompany)
        return false;
      if (selectedPriority !== "all" && t.priority !== selectedPriority)
        return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const hit =
          t.ticket_number.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [tickets, queueTab, selectedCompany, selectedPriority, search]);

  async function handleQuickAccept(ticketId: string) {
    await ticketsApi.accept(ticketId);
    await loadData();
  }

  const queueItems: { key: QueueTab; label: string; count: number }[] = [
    { key: "pending", label: "Pending Tickets", count: counts.pending },
    { key: "escalated", label: "SLA Escalated", count: counts.escalated },
    { key: "in_progress", label: "In Progress", count: counts.in_progress },
    { key: "resolved", label: "Resolved / Closed", count: counts.resolved },
    { key: "all", label: "All Tickets", count: counts.all },
  ];

  function canAccept(status: TicketStatus) {
    return (
      status === "pending_acceptance" ||
      status === "escalated_l1" ||
      status === "escalated_l2"
    );
  }

  return (
    <div className="flex min-h-full">
      {/* Secondary Queue Filter Sidebar (HappyFox-style) */}
      <aside className="hidden w-60 shrink-0 border-r border-[#012840]/10 bg-[#F8FAFC] p-4 md:block">
        <div className="mb-3 text-[11px] font-bold uppercase tracking-wider text-[#F15A3B]">
          Queues
        </div>
        <div className="space-y-1">
          {queueItems.map((item) => (
            <button
              key={item.key}
              onClick={() => setQueueTab(item.key)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-semibold transition ${
                queueTab === item.key
                  ? "bg-[#012840] text-[#FFFFFF]"
                  : "text-[#012840] hover:bg-[#012840]/5"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  queueTab === item.key
                    ? "bg-[#F15A3B] text-[#FFFFFF]"
                    : "bg-[#012840]/10 text-[#012840]"
                }`}
              >
                {item.count}
              </span>
            </button>
          ))}
        </div>

        {/* Company Filter (Global roles see all companies) */}
        {isGlobal && companies.length > 0 && (
          <div className="mt-6">
            <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#F15A3B]">
              Companies
            </div>
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="w-full rounded-lg border border-[#012840]/15 bg-[#FFFFFF] px-2.5 py-2 text-xs font-medium text-[#012840]"
            >
              <option value="all">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Priority Filter */}
        <div className="mt-5">
          <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#F15A3B]">
            Priority
          </div>
          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            className="w-full rounded-lg border border-[#012840]/15 bg-[#FFFFFF] px-2.5 py-2 text-xs font-medium text-[#012840]"
          >
            <option value="all">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </aside>

      {/* Main Ticket Cards List */}
      <div className="flex-1 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-[#012840]">
              {isGlobal ? "Global Ticket Queue" : "Company Support Queue"}
            </h1>
            <p className="text-xs text-[#012840]/60">
              Showing {filteredTickets.length} of {tickets.length} tickets
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, title, category..."
              className="w-56 rounded-lg border border-[#012840]/20 bg-[#FFFFFF] px-3 py-2 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
            />
            <button
              onClick={loadData}
              className="flex items-center gap-1.5 rounded-lg border border-[#012840]/15 bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#012840] hover:border-[#F15A3B]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-[#012840]/60">
            Loading ticket queue...
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="rounded-2xl border border-[#012840]/10 bg-[#F8FAFC] p-12 text-center text-sm text-[#012840]/60">
            No tickets match the selected filters.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredTickets.map((ticket) => {
              const statusInfo = STATUS_META[ticket.status];
              const prioInfo = PRIORITY_META[ticket.priority];
              return (
                <div
                  key={ticket.id}
                  className="rounded-xl border border-[#012840]/12 bg-[#FFFFFF] p-4 shadow-sm transition hover:border-[#F15A3B]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      {/* Left ID + Status Block (HappyFox style) */}
                      <div className="w-32 shrink-0 text-center">
                        <div className="text-xs font-bold text-[#012840]">
                          #{ticket.ticket_number}
                        </div>
                        <div
                          className={`mt-1.5 rounded px-2 py-1 text-[10px] font-bold uppercase ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </div>
                      </div>

                      {/* Title (strictly #012840 navy) & Description preview */}
                      <div>
                        <Link
                          to={`/tickets/${ticket.id}`}
                          className="text-base font-bold text-[#012840] hover:underline"
                        >
                          {ticket.title}
                        </Link>
                        <p className="mt-0.5 line-clamp-1 text-xs text-[#012840]/65">
                          {ticket.description}
                        </p>

                        {ticket.is_cross_company_override && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-[#012840] px-2 py-0.5 text-[10px] font-semibold text-[#FFFFFF]">
                            <ShieldAlert className="h-3 w-3 text-[#F15A3B]" />
                            Cross-Company Override
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right Action Buttons */}
                    <div className="flex items-center gap-2">
                      {canAccept(ticket.status) && (
                        <button
                          onClick={() => handleQuickAccept(ticket.id)}
                          className="rounded-lg bg-[#F15A3B] px-3 py-1.5 text-xs font-semibold text-[#FFFFFF] hover:bg-[#d94b2d]"
                        >
                          Accept Ticket
                        </button>
                      )}
                      <Link
                        to={`/tickets/${ticket.id}`}
                        className="rounded-lg border border-[#012840]/20 px-3 py-1.5 text-xs font-semibold text-[#012840] hover:bg-[#012840] hover:text-[#FFFFFF]"
                      >
                        Open
                      </Link>
                    </div>
                  </div>

                  {/* Metadata Footer Strip */}
                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#012840]/10 pt-2.5 text-xs text-[#012840]/70 sm:grid-cols-4">
                    <div>
                      <span className="block text-[10px] uppercase text-[#012840]/45">
                        Company
                      </span>
                      <span className="font-semibold text-[#012840]">
                        {companyNameById[ticket.company_id] || "Assigned Company"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#012840]/45">
                        Priority
                      </span>
                      <span
                        className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${prioInfo.className}`}
                      >
                        {prioInfo.label}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#012840]/45">
                        Category
                      </span>
                      <span className="truncate font-medium text-[#012840]">
                        {ticket.category}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#012840]/45">
                        L1 SLA Target (15m)
                      </span>
                      <span className="flex items-center gap-1 font-medium text-[#012840]">
                        <Clock className="h-3 w-3 text-[#F15A3B]" />
                        {ticket.sla_l1_due_at
                          ? new Date(ticket.sla_l1_due_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
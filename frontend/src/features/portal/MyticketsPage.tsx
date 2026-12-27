/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, PlusCircle, RefreshCw, Search } from "lucide-react";
import type { Ticket } from "../../shared/types";
import { PRIORITY_META, STATUS_META, ticketsApi } from "../tickets/ticketsApi";

type FilterTab = "all" | "active" | "resolved";

export function MyTicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");

  async function loadTickets() {
    setLoading(true);
    try {
      const list = await ticketsApi.list();
      setTickets(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTickets();
  }, []);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      const isResolved = t.status === "resolved" || t.status === "closed";
      if (filter === "active" && isResolved) return false;
      if (filter === "resolved" && !isResolved) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.ticket_number.toLowerCase().includes(q) ||
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [tickets, filter, search]);

  const activeCount = tickets.filter(
    (t) => t.status !== "resolved" && t.status !== "closed"
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      {/* Header Strip */}
      <div className="relative overflow-hidden rounded-2xl bg-[#012840] p-5 text-[#FFFFFF] shadow-sm">
        <div className="absolute inset-y-0 left-0 w-1.5 bg-[#F15A3B]" />
        <div className="flex flex-wrap items-center justify-between gap-4 pl-2">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#F15A3B]">
              Employee Ticket Tracker
            </div>
            <h1 className="mt-0.5 text-xl font-extrabold">
              My Tickets ({tickets.length})
            </h1>
            <p className="text-xs text-white/70">
              {activeCount} active • {tickets.length - activeCount} resolved
            </p>
          </div>

          <Link
            to="/portal"
            className="flex items-center gap-1.5 rounded-xl bg-[#F15A3B] px-4 py-2.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d]"
          >
            <PlusCircle className="h-4 w-4" />
            New Issue / Request
          </Link>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#012840]/10 p-1">
          {(["all", "active", "resolved"] as FilterTab[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition ${
                filter === tab
                  ? "bg-[#012840] text-[#FFFFFF]"
                  : "text-[#012840] hover:bg-[#FFFFFF]/60"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#012840]/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ticket ID or subject..."
              className="w-56 rounded-xl border border-[#012840]/15 bg-[#FFFFFF] py-2 pl-8 pr-3 text-xs text-[#012840] outline-none focus:border-[#F15A3B]"
            />
          </div>
          <button
            onClick={loadTickets}
            className="rounded-xl border border-[#012840]/15 bg-[#FFFFFF] p-2 text-[#012840] hover:border-[#F15A3B]"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Tickets List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[#012840]/60">
          Loading your tickets...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#012840]/20 bg-[#FFFFFF] p-10 text-center text-sm text-[#012840]/60">
          No tickets found in this view.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((ticket) => {
            const statusInfo = STATUS_META[ticket.status];
            const prioInfo = PRIORITY_META[ticket.priority];
            return (
              <Link
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#012840]/12 bg-[#FFFFFF] p-4 shadow-sm transition hover:border-[#F15A3B]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold text-[#012840]">
                      #{ticket.ticket_number}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${statusInfo.badgeClass}`}
                    >
                      {statusInfo.label}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${prioInfo.className}`}
                    >
                      {prioInfo.label}
                    </span>
                  </div>
                  <div className="mt-1 text-base font-bold text-[#012840] group-hover:underline">
                    {ticket.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[#012840]/60">
                    {ticket.category} •{" "}
                    {new Date(ticket.created_at).toLocaleString()}
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 rounded-lg bg-[#012840]/5 px-3 py-1.5 text-xs font-bold text-[#012840] transition group-hover:bg-[#F15A3B] group-hover:text-[#FFFFFF]">
                  Open <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
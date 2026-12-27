import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Circle, MessageSquare, Send } from "lucide-react";
import type { Ticket, TicketDetail, User } from "../../shared/types";
import { useAuth } from "../auth/AuthContext";
import { STATUS_META, ticketsApi } from "../tickets/ticketsApi";

export function ChatPage() {
  const { user } = useAuth();
  const isGlobal = user?.role === "super_admin" || user?.role === "it_lead";

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [agents, setAgents] = useState<User[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [activeDetail, setActiveDetail] = useState<TicketDetail | null>(null);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function init() {
      const list = await ticketsApi.list();
      setTickets(list);
      if (list.length > 0) {
        setSelectedTicketId(list[0].id);
      }
      if (isGlobal) {
        const agentList = await ticketsApi.listSupportAgents();
        setAgents(agentList);
      }
    }
    init();
  }, [isGlobal]);

  // Fetch active ticket thread + auto-poll every 5 seconds for live replies
  useEffect(() => {
    if (!selectedTicketId) return;
    let cancelled = false;

    async function loadThread() {
      try {
        const detail = await ticketsApi.getDetail(selectedTicketId!);
        if (!cancelled) setActiveDetail(detail);
      } catch {
        // Ignore transient polling errors
      }
    }

    loadThread();
    const interval = setInterval(loadThread, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [selectedTicketId]);

  async function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!selectedTicketId || !message.trim()) return;
    setSending(true);
    try {
      await ticketsApi.addComment(selectedTicketId, message.trim(), false);
      setMessage("");
      const updated = await ticketsApi.getDetail(selectedTicketId);
      setActiveDetail(updated);
    } finally {
      setSending(false);
    }
  }

  function getAssigneeLabel(ticket: Ticket): string {
    if (!ticket.assigned_to_id) return "Awaiting IT Assignment";
    const found = agents.find((a) => a.id === ticket.assigned_to_id);
    if (found) return found.full_name;
    if (ticket.assigned_to_id === user?.id) return `${user.full_name} (You)`;
    return "Assigned IT Specialist";
  }

  const publicMessages =
    activeDetail?.comments.filter((c) => !c.is_internal) || [];

  return (
    <div className="flex h-full overflow-hidden">
      {/* Left Ticket Channels Rail (#012840 dark panel) */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-white/10 bg-[#012840] text-[#FFFFFF]">
        <div className="border-b border-white/10 p-4">
          <div className="flex items-center gap-2 text-sm font-bold">
            <MessageSquare className="h-4 w-4 text-[#F15A3B]" />
            Active Ticket Chats
          </div>
          <p className="mt-0.5 text-[11px] text-white/60">
            Live messaging synced with ticket replies
          </p>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto p-2.5">
          {tickets.length === 0 ? (
            <div className="p-4 text-xs text-white/60">
              No active tickets to chat on yet.
            </div>
          ) : (
            tickets.map((t) => {
              const isActive = t.id === selectedTicketId;
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedTicketId(t.id)}
                  className={`w-full rounded-xl p-3 text-left transition ${
                    isActive
                      ? "bg-[#F15A3B] text-[#FFFFFF]"
                      : "bg-white/5 text-white/85 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span>#{t.ticket_number}</span>
                    <span className="opacity-85">
                      {STATUS_META[t.status].label}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-semibold">
                    {t.title}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[10px] opacity-80">
                    <Circle
                      className={`h-2 w-2 fill-current ${
                        t.assigned_to_id ? "text-emerald-300" : "text-amber-300"
                      }`}
                    />
                    <span className="truncate">{getAssigneeLabel(t)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Chat Stream */}
      <div className="flex flex-1 flex-col bg-[#FFFFFF]">
        {!activeDetail ? (
          <div className="flex flex-1 items-center justify-center text-sm text-[#012840]/55">
            Select a ticket on the left to open the conversation.
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between border-b border-[#012840]/10 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#012840]">
                    #{activeDetail.ticket_number}
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                      STATUS_META[activeDetail.status].badgeClass
                    }`}
                  >
                    {STATUS_META[activeDetail.status].label}
                  </span>
                </div>
                <h2 className="mt-0.5 text-base font-bold text-[#012840]">
                  {activeDetail.title}
                </h2>
                <div className="text-xs text-[#012840]/60">
                  Assigned to:{" "}
                  <span className="font-semibold text-[#012840]">
                    {getAssigneeLabel(activeDetail)}
                  </span>
                </div>
              </div>

              <Link
                to={`/tickets/${activeDetail.id}`}
                className="rounded-lg border border-[#012840]/20 px-3 py-1.5 text-xs font-semibold text-[#012840] hover:border-[#F15A3B] hover:text-[#F15A3B]"
              >
                Full Ticket View
              </Link>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-6">
              {/* Opening Ticket Context Bubble */}
              <div className="max-w-xl rounded-2xl border border-[#012840]/10 bg-[#FFFFFF] p-4 shadow-sm">
                <div className="text-[11px] font-bold text-[#F15A3B]">
                  Ticket Opened •{" "}
                  {new Date(activeDetail.created_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-[#012840]">
                  {activeDetail.description}
                </p>
              </div>

              {publicMessages.map((msg) => {
                const isMine = msg.author_id === user?.id;
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-lg rounded-2xl px-4 py-3 text-sm shadow-sm ${
                        isMine
                          ? "bg-[#012840] text-[#FFFFFF]"
                          : "border border-[#012840]/10 bg-[#FFFFFF] text-[#012840]"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.body}</p>
                      <div
                        className={`mt-1 text-right text-[10px] ${
                          isMine ? "text-white/60" : "text-[#012840]/45"
                        }`}
                      >
                        {isMine ? "You" : "Participant"} •{" "}
                        {new Date(msg.created_at).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Composer */}
            <form
              onSubmit={handleSend}
              className="flex items-center gap-3 border-t border-[#012840]/10 bg-[#FFFFFF] p-4"
            >
              <input
                type="text"
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 rounded-xl border border-[#012840]/20 px-4 py-2.5 text-sm text-[#012840] outline-none focus:border-[#F15A3B]"
              />
              <button
                type="submit"
                disabled={sending}
                className="flex items-center gap-1.5 rounded-xl bg-[#F15A3B] px-5 py-2.5 text-xs font-bold text-[#FFFFFF] hover:bg-[#d94b2d] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                Send
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
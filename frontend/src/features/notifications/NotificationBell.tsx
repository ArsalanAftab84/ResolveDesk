import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { notificationsApi, type AppNotification } from "./notificationsApi";

export function NotificationBell() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AppNotification[]>([]);
  const [open, setOpen] = useState(false);

  async function loadNotifications() {
    try {
      const list = await notificationsApi.list();
      setItems(list);
    } catch {
      // Ignore polling hiccups
    }
  }

  useEffect(() => {
    loadNotifications();
    const id = setInterval(loadNotifications, 10000);
    return () => clearInterval(id);
  }, []);

  const unreadCount = items.filter((n) => !n.is_read).length;

  async function handleItemClick(notif: AppNotification) {
    if (!notif.is_read) {
      await notificationsApi.markRead(notif.id);
      setItems((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
    setOpen(false);
    if (notif.notif_type === "approval_request") {
      navigate("/approvals");
    } else if (notif.ticket_id) {
      navigate(`/tickets/${notif.ticket_id}`);
    }
  }

  async function handleMarkAllRead() {
    await notificationsApi.markAllRead();
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-xl border border-[#012840]/15 bg-[#FFFFFF] p-2 text-[#012840] transition hover:border-[#F15A3B] hover:text-[#F15A3B]"
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#F15A3B] px-1 text-[10px] font-extrabold text-[#FFFFFF]">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-[#012840]/15 bg-[#FFFFFF] shadow-2xl">
          <div className="flex items-center justify-between bg-[#012840] px-4 py-3 text-[#FFFFFF]">
            <span className="text-xs font-bold">
              Notifications ({unreadCount} unread)
            </span>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="flex items-center gap-1 text-[11px] font-semibold text-[#F15A3B] hover:underline"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 divide-y divide-[#012840]/10 overflow-y-auto">
            {items.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#012840]/55">
                No notifications yet.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  onClick={() => handleItemClick(n)}
                  className={`block w-full px-4 py-3 text-left transition hover:bg-[#F8FAFC] ${
                    !n.is_read ? "bg-[#F15A3B]/5" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#012840]">
                      {n.title}
                    </span>
                    {!n.is_read && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#F15A3B]" />
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#012840]/70">
                    {n.message}
                  </p>
                  <div className="mt-1 text-[10px] text-[#012840]/45">
                    {new Date(n.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

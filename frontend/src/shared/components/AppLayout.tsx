import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Building2,
  HandHelping,
  HardDrive,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Ticket as TicketIcon,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import { ticketsApi } from "../../features/tickets/ticketsApi";
import { NotificationBell } from "../../features/notifications/NotificationBell";
import type { UserRole } from "../types";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  showTicketBadge?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    to: "/dashboard",
    label: "Command Center",
    icon: LayoutDashboard,
    roles: ["super_admin", "it_lead"],
  },
  {
    to: "/tickets",
    label: "Ticket Queue",
    icon: Inbox,
    roles: ["super_admin", "it_lead", "it_support"],
  },
  {
    to: "/portal",
    label: "Submit Issue / Request",
    icon: PlusCircle,
    roles: ["employee"],
  },
  {
    to: "/my-tickets",
    label: "My Tickets",
    icon: TicketIcon,
    roles: ["employee"],
    showTicketBadge: true,
  },
  {
    to: "/chat",
    label: "Live Ticket Chat",
    icon: MessageSquare,
    roles: ["super_admin", "it_lead", "it_support", "employee"],
  },
  {
    to: "/entities",
    label: "Entities",
    icon: Building2,
    roles: ["super_admin", "it_lead", "it_support"],
  },
  {
    to: "/approvals",
    label: "Approvals",
    icon: HandHelping,
    roles: ["super_admin", "it_lead"],
  },
];

const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Admin",
  it_lead: "Global IT Lead",
  it_support: "IT Support",
  employee: "Employee",
};

export function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [myTicketCount, setMyTicketCount] = useState(0);

  useEffect(() => {
    if (user?.role !== "employee") return;

    async function fetchCount() {
      try {
        const list = await ticketsApi.list();
        setMyTicketCount(list.length);
      } catch {
        // Ignore transient load errors
      }
    }

    fetchCount();
    window.addEventListener("rdesk:tickets-updated", fetchCount);
    return () =>
      window.removeEventListener("rdesk:tickets-updated", fetchCount);
  }, [user?.role]);

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  const initials = user.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="flex h-screen overflow-hidden bg-[#F1F5F9] text-[#012840]">
      {/* Extendible / Minimizable Sidebar (#012840 Navy + #F15A3B Orange) */}
      <aside
        className={`flex shrink-0 flex-col bg-[#012840] text-[#FFFFFF] transition-all duration-200 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Brand Header + Collapse Toggle */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F15A3B] text-base font-extrabold text-[#FFFFFF] shadow-sm">
              R
            </div>
            {!collapsed && (
              <div className="truncate">
                <div className="text-base font-bold leading-none">RDesk</div>
                <div className="mt-0.5 text-[11px] text-white/60">
                  ITSM Workspace
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
            className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/10 hover:text-[#F15A3B]"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1.5 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const hasBadge = Boolean(item.showTicketBadge && myTicketCount > 0);

            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `relative flex items-center rounded-xl py-2.5 text-sm font-semibold transition ${
                    collapsed
                      ? "justify-center px-2"
                      : "justify-between gap-3 px-3"
                  } ${
                    isActive
                      ? "bg-[#F15A3B] text-[#FFFFFF] shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-[#FFFFFF]"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="flex min-w-0 items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </span>

                    {hasBadge && !collapsed && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                          isActive
                            ? "bg-[#FFFFFF] text-[#012840]"
                            : "bg-[#F15A3B] text-[#FFFFFF]"
                        }`}
                      >
                        {myTicketCount}
                      </span>
                    )}

                    {hasBadge && collapsed && (
                      <span className="absolute right-2 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F15A3B] px-1 text-[9px] font-extrabold text-[#FFFFFF] ring-2 ring-[#012840]">
                        {myTicketCount}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}

          {/* Future IT Assets Slot */}
          {(user.role === "super_admin" || user.role === "it_lead") && (
            <div
              title={collapsed ? "IT Assets (Coming Soon)" : undefined}
              className={`mt-4 flex items-center rounded-xl border border-dashed border-white/15 py-2 text-xs text-white/45 ${
                collapsed ? "justify-center px-2" : "justify-between px-3"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <HardDrive className="h-4 w-4 shrink-0" />
                {!collapsed && "IT Assets"}
              </span>
              {!collapsed && (
                <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                  Soon
                </span>
              )}
            </div>
          )}
        </nav>

        {/* Signed-in User Footer */}
        <div className="border-t border-white/10 p-3">
          <div
            className={`mb-3 flex items-center ${
              collapsed ? "justify-center" : "gap-3 px-1"
            }`}
          >
            <div
              title={`${user.full_name} (${ROLE_LABELS[user.role]})`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F15A3B] text-xs font-bold text-[#FFFFFF]"
            >
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-[#FFFFFF]">
                  {user.full_name}
                </div>
                <div className="truncate text-[11px] font-semibold text-[#F15A3B]">
                  {ROLE_LABELS[user.role]}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={handleLogout}
            title={collapsed ? "Sign Out" : undefined}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-semibold text-white/85 transition hover:border-[#F15A3B] hover:bg-[#F15A3B]/15 hover:text-[#FFFFFF]"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Canvas */}
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#012840]/10 bg-[#FFFFFF] px-6">
          <div className="text-xs font-bold uppercase tracking-wider text-[#012840]/60">
            RDesk • {ROLE_LABELS[user.role]}
          </div>
          <NotificationBell />
        </header>

        <main className="flex-1 overflow-y-auto bg-[#F1F5F9]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

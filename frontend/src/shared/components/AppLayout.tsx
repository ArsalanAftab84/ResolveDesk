import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Inbox,
  PlusCircle,
  MessageSquare,
  Building2,
  LogOut,
  HardDrive,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext";
import type { UserRole } from "../types";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: UserRole[];
  comingSoon?: boolean;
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
    label: "Submit Request / Issue",
    icon: PlusCircle,
    roles: ["super_admin", "it_lead", "it_support", "employee"],
  },
  {
    to: "/chat",
    label: "Live Ticket Chat",
    icon: MessageSquare,
    roles: ["super_admin", "it_lead", "it_support", "employee"],
  },
  {
    to: "/organizations",
    label: "Organizations",
    icon: Building2,
    roles: ["super_admin", "it_lead", "it_support"],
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

  if (!user) return null;

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#F8FAFC] text-[#012840]">
      {/* Left Sidebar (#012840 background, #FFFFFF text, #F15A3B active pill) */}
      <aside className="flex w-64 shrink-0 flex-col bg-[#012840] text-[#FFFFFF]">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F15A3B] text-base font-extrabold text-[#FFFFFF]">
            R
          </div>
          <div>
            <div className="text-base font-bold leading-none">RDesk</div>
            <div className="mt-0.5 text-[11px] text-white/60">ITSM Workspace</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#F15A3B] text-[#FFFFFF] shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-[#FFFFFF]"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {/* Placeholder slot for future Excel-grid IT Asset Management */}
          {(user.role === "super_admin" || user.role === "it_lead") && (
            <div className="mt-4 flex items-center justify-between rounded-lg border border-dashed border-white/15 px-3 py-2 text-xs text-white/45">
              <span className="flex items-center gap-2.5">
                <HardDrive className="h-4 w-4" />
                IT Assets
              </span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px]">
                Soon
              </span>
            </div>
          )}
        </nav>

        {/* Signed-in User Footer */}
        <div className="border-t border-white/10 p-4">
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F15A3B] text-xs font-bold text-[#FFFFFF]">
              {user.full_name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-[#FFFFFF]">
                {user.full_name}
              </div>
              <div className="truncate text-[11px] font-medium text-[#F15A3B]">
                {ROLE_LABELS[user.role]}
              </div>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 py-2 text-xs font-semibold text-white/85 transition hover:bg-white/10 hover:text-[#FFFFFF]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-[#FFFFFF]">
        <Outlet />
      </main>
    </div>
  );
}
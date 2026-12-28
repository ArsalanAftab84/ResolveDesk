import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../shared/components/AppLayout";
import { getHomeRouteForRole, useAuth } from "../features/auth/AuthContext";
import { LoginPage } from "../features/auth/LoginPage";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import { HealthPage } from "../features/system/HealthPage";
import { PortalPage } from "../features/portal/PortalPage";
import { TicketQueuePage } from "../features/tickets/TicketQueuePage";
import { TicketDetailPage } from "../features/tickets/TicketDetailPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { EntitiesPage } from "../features/Entities/EntitiesPage";
import { ApprovalsPage } from "../features/approvals/ApprovalsPage";
import { ChatPage } from "../features/chat/ChatPage";
import { MyTicketsPage } from "../features/portal/MyticketsPage";

function ComingNext({ title }: { title: string }) {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-[#012840]">{title}</h1>
      <p className="mt-2 text-sm text-[#012840]/65">
        Ready for Part 2B feature module drop-in.
      </p>
    </div>
  );
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomeRouteForRole(user.role)} replace />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/health" element={<HealthPage />} />
        <Route path="/" element={<RootRedirect />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["super_admin", "it_lead"]}>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tickets"
            element={
              <ProtectedRoute
                allowedRoles={["super_admin", "it_lead", "it_support"]}
              >
                <TicketQueuePage />
              </ProtectedRoute>
            }
          />
          <Route path="/tickets/:ticketId" element={<TicketDetailPage />} />
          <Route
            path="/portal"
            element={
              <ProtectedRoute allowedRoles={["employee"]}>
                <PortalPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/chat"
            element={<ComingNext title="Live Ticket Chat" />}
          />
          <Route
            path="/entities"
            element={
              <ProtectedRoute
                allowedRoles={["super_admin", "it_lead", "it_support"]}
              >
                <EntitiesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-tickets"
            element={
              <ProtectedRoute allowedRoles={["employee"]}>
                <MyTicketsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/approvals"
            element={
              <ProtectedRoute
                allowedRoles={["super_admin", "it_lead"]}
              >
                <ApprovalsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

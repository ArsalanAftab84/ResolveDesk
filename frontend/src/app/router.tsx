import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "../shared/components/AppLayout";
import { getHomeRouteForRole, useAuth } from "../features/auth/AuthContext";
import { LoginPage } from "../features/auth/LoginPage";
import { HealthPage } from "../features/system/HealthPage";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";

function ComingNext({ title }: { title: string }) {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-[#012840]">{title}</h1>
      <p className="mt-2 text-sm text-[#012840]/65">
        Ready for Part 2 feature module drop-in.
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
                <ComingNext title="IT Lead Global Command Center" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tickets"
            element={
              <ProtectedRoute
                allowedRoles={["super_admin", "it_lead", "it_support"]}
              >
                <ComingNext title="Ticket Queue" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tickets/:ticketId"
            element={<ComingNext title="Ticket Detail View" />}
          />
          <Route
            path="/portal"
            element={<ComingNext title="Employee Complaint & Request Portal" />}
          />
          <Route
            path="/chat"
            element={<ComingNext title="Live Assigned-Agent Chat" />}
          />
          <Route
            path="/organizations"
            element={
              <ProtectedRoute
                allowedRoles={["super_admin", "it_lead", "it_support"]}
              >
                <ComingNext title="Organizations & Departments" />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
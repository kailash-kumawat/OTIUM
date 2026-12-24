import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext";
import AuthLayout from "../layouts/AuthLayout";
import AuthCard from "../components/auth/AuthCard";
import PrimaryButton from "../components/ui/PrimaryButton";

function SessionCheck({ error, retry }) {
  return (
    <AuthLayout className="session-page">
      <AuthCard className="signup-card">
        <div className="auth-content" role={error ? "alert" : "status"}>
          <h1>{error ? "Unable to check your session" : "Checking your session"}</h1>
          {error && <><p className="auth-subtitle">{error}</p><PrimaryButton onClick={retry}>Try again</PrimaryButton></>}
        </div>
      </AuthCard>
    </AuthLayout>
  );
}

export function ProtectedRoute() {
  const { user, initializing, sessionError, initialize } = useAuth();
  const location = useLocation();
  if (initializing || sessionError) return <SessionCheck error={sessionError} retry={initialize} />;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname + location.search + location.hash }} />;
  return <Outlet />;
}

export function GuestRoute() {
  const { user, initializing } = useAuth();
  if (initializing) return <SessionCheck />;
  return user ? <Navigate to="/workspace" replace /> : <Outlet />;
}

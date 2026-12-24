import { useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import AuthLayout from "../../layouts/AuthLayout";
import AuthCard from "../../components/auth/AuthCard";
import AuthFeedback from "../../components/auth/AuthFeedback";
import PrimaryButton from "../../components/ui/PrimaryButton";
import useAuthSubmission from "../../hooks/useAuthSubmission";

export default function Workspace() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { loading, error, submit } = useAuthSubmission();

  const handleSignOut = () => submit(signOut, () => {
    navigate("/signin", { replace: true, state: { message: "You have signed out." } });
    return "";
  });

  return (
    <AuthLayout className="session-page">
      <AuthCard className="signup-card">
        <div className="auth-content">
          <p className="eyebrow">Your OTIUM space</p>
          <h1>Welcome, {user.name}</h1>
          <p className="auth-subtitle">Your session is active.</p>
          <AuthFeedback error={error} />
          <PrimaryButton className="form-submit" type="button" disabled={loading} onClick={handleSignOut}>
            {loading ? "Signing out…" : "Sign out"}
          </PrimaryButton>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}

import { useEffect, useState } from "react";
import { Link } from "react-router";
import AuthLayout from "../../layouts/AuthLayout";
import AuthCard from "../../components/auth/AuthCard";
import AuthFeedback from "../../components/auth/AuthFeedback";
import PasswordField from "../../components/ui/PasswordField";
import PrimaryButton from "../../components/ui/PrimaryButton";
import useAuthSubmission from "../../hooks/useAuthSubmission";
import { newPasswordError } from "../../auth/validation";
import { useAuth } from "../../auth/AuthContext";
import { resetPassword } from "../../services/authService";

export default function ResetPassword() {
  const { invalidate } = useAuth();
  const [link] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return { token: params.get("token"), email: params.get("email") };
  });
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const { loading, error, success, showError, submit } = useAuthSubmission();
  const validLink = /^[a-f0-9]{64}$/i.test(link.token || "") && Boolean(link.email);

  useEffect(() => {
    if (window.location.search) {
      window.history.replaceState(window.history.state, "", window.location.pathname);
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const passwordError = newPasswordError(password);
    if (passwordError || password !== confirmation) {
      showError(passwordError || "Passwords do not match.");
      return;
    }
    await submit(
      () => resetPassword({ ...link, newPassword: password }),
      () => {
        invalidate();
        setPassword("");
        setConfirmation("");
        return "Password reset successfully. You can sign in now.";
      },
    );
  };

  return (
    <AuthLayout className="reset-password-page">
      <AuthCard className="signup-card">
        <div className="auth-content">
          <h1>Reset password</h1>
          <p className="auth-subtitle">Choose a new password for your account.</p>
          {validLink && !success ? (
            <form className="auth-form" onSubmit={handleSubmit}>
              <PasswordField id="reset-password" label="New password" autoComplete="new-password"
                value={password} onChange={(event) => setPassword(event.target.value)} />
              <PasswordField id="reset-confirmation" label="Confirm password" autoComplete="new-password"
                value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
              <AuthFeedback error={error} />
              <PrimaryButton className="form-submit" type="submit" disabled={loading}>
                {loading ? "Resetting…" : "Reset password"}
              </PrimaryButton>
            </form>
          ) : (
            <AuthFeedback
              error={!validLink ? "This reset link is invalid. Request a new link." : ""}
              success={success}
            />
          )}
          <p className="auth-footer">
            {!validLink && <><Link to="/forgot-password">Request a new link</Link> · </>}
            <Link to="/signin">Return to sign in</Link>
          </p>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}

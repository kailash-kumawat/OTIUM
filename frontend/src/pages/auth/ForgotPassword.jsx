import { useState } from "react";
import { Link } from "react-router";
import { requestPasswordReset } from "../../services/authService";
import AuthLayout from "../../layouts/AuthLayout";
import AuthCard from "../../components/auth/AuthCard";
import AuthFeedback from "../../components/auth/AuthFeedback";
import PrimaryButton from "../../components/ui/PrimaryButton";
import useAuthSubmission from "../../hooks/useAuthSubmission";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const { loading, error, success, submit } = useAuthSubmission();

  const handleSubmit = async (event) => {
    event.preventDefault();
    await submit(
      () => requestPasswordReset(email.trim()),
      (response) => response.message || "If that email exists, we’ve sent a reset link.",
    );
  };

  return (
    <AuthLayout className="forgot-password-page">
      <AuthCard className="recovery-card">
        <div className="auth-content">
          <svg
            aria-hidden="true"
            className="recovery-sprig"
            fill="none"
            viewBox="0 0 96 48"
          >
            <path
              d="M8 41C31 33 53 20 87 6"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M31 32C18 33 10 28 7 18c12-1 21 4 24 14Z"
              fill="currentColor"
            />
            <path
              d="M45 25C41 14 45 6 56 1c5 10 2 19-11 24Z"
              fill="currentColor"
            />
            <path
              d="M53 22C42 19 37 12 38 2c11 3 17 9 15 20Z"
              fill="currentColor"
            />
            <path
              d="M62 17C64 7 71 2 83 3c-1 11-8 16-21 14Z"
              fill="currentColor"
            />
            <path
              d="M21 37C12 41 5 40 0 34c8-5 15-4 21 3Z"
              fill="currentColor"
            />
          </svg>
          <h1>Forgot password</h1>
          <p className="auth-subtitle">
            Enter your email and we’ll send reset instructions.
          </p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field-group recovery-field">
              <label className="recovery-label" htmlFor="recovery-email">
                Email address
              </label>
              <div className="recovery-input-wrap">
                <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                  <rect
                    height="15"
                    rx="1.5"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    width="20"
                    x="2"
                    y="4.5"
                  />
                  <path
                    d="m3 6 9 7 9-7"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                </svg>
                <input
                  autoComplete="email"
                  id="recovery-email"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Email address"
                  required
                  type="email"
                  value={email}
                />
              </div>
            </div>
            <AuthFeedback error={error} success={success} />
            <PrimaryButton
              className="form-submit"
              disabled={loading}
              type="submit"
            >
              {loading ? "Sending…" : "Send reset instructions"}
            </PrimaryButton>
          </form>
        </div>
      </AuthCard>
      <p className="recovery-return">
        <Link to="/signin">Return to sign in</Link>
      </p>
    </AuthLayout>
  );
}

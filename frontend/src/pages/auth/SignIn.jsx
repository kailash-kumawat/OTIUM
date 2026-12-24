import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/AuthContext";
import PasswordField from "../../components/ui/PasswordField";
import AuthLayout from "../../layouts/AuthLayout";
import AuthCard from "../../components/auth/AuthCard";
import AuthFeedback from "../../components/auth/AuthFeedback";
import PrimaryButton from "../../components/ui/PrimaryButton";
import TextField from "../../components/ui/TextField";
import useAuthSubmission from "../../hooks/useAuthSubmission";

const emptyCredentials = { email: "", password: "" };

export default function SignIn() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [form, setForm] = useState({ ...emptyCredentials, email: location.state?.email || "" });
  const { loading, error, success, submit } = useAuthSubmission();

  const handleSubmit = async (event) => {
    event.preventDefault();
    await submit(
      () => signIn({ email: form.email.trim(), password: form.password }),
      () => {
        const destination = location.state?.from;
        navigate(typeof destination === "string" && /^\/workspace(?:[/?#]|$)/.test(destination) ? destination : "/workspace", { replace: true });
        return "";
      },
    );
  };

  return (
    <AuthLayout className="signin-page">
      <AuthCard className="signin-card">
        <div className="auth-content">
          <nav aria-label="Account access" className="auth-mobile-switch">
            <Link to="/signup">Sign up</Link>
            <Link aria-current="page" to="/signin">
              Sign in
            </Link>
          </nav>
          <p className="eyebrow">Welcome back</p>
          <h1>Sign in</h1>
          <p className="auth-subtitle">Welcome back to OTIUM.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <TextField
              id="signin-email"
              label="Email address"
              autoComplete="username"
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              required
              type="email"
              value={form.email}
            />
            <PasswordField
              autoComplete="current-password"
              id="signin-password"
              label="Password"
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              value={form.password}
            />
            <div className="forgot-row">
              <Link to="/forgot-password">Forgot password?</Link>
            </div>
          <AuthFeedback error={error} success={success || location.state?.message} />
            <PrimaryButton
              className="form-submit"
              disabled={loading}
              type="submit"
            >
              {loading ? "Signing in…" : "Sign in"}
            </PrimaryButton>
          </form>
          <p className="auth-footer signin-footer">
            Your space is here when you need it.
          </p>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}

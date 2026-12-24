import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { register } from "../../services/authService";
import PasswordField from "../../components/ui/PasswordField";
import AuthLayout from "../../layouts/AuthLayout";
import AuthCard from "../../components/auth/AuthCard";
import AuthFeedback from "../../components/auth/AuthFeedback";
import PrimaryButton from "../../components/ui/PrimaryButton";
import TextField from "../../components/ui/TextField";
import useAuthSubmission from "../../hooks/useAuthSubmission";
import { newPasswordError } from "../../auth/validation";

const emptyCredentials = { email: "", password: "" };

export default function SignUp() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", ...emptyCredentials });
  const { loading, error, success, showError, submit } = useAuthSubmission();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      showError("Please enter your name.");
      return;
    }
    const passwordError = newPasswordError(form.password);
    if (passwordError) {
      showError(passwordError);
      return;
    }
    await submit(
      () => register({ name: form.name.trim(), email: form.email.trim(), password: form.password }),
      () => {
        navigate("/signin", { replace: true, state: { message: "Your account is ready. Sign in to continue.", email: form.email.trim() } });
        return "";
      },
    );
  };

  return (
    <AuthLayout className="signup-page">
      <AuthCard className="signup-card">
        <div className="auth-content">
          <nav aria-label="Account access" className="auth-mobile-switch">
            <Link aria-current="page" to="/signup">
              Sign up
            </Link>
            <Link to="/signin">Sign in</Link>
          </nav>
          <p className="eyebrow">A thoughtful beginning</p>
          <h1>Sign up</h1>
          <p className="auth-subtitle">Create your OTIUM account.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <TextField
              id="signup-name"
              label="Name"
              autoComplete="name"
              maxLength={120}
              onChange={(event) =>
                setForm({ ...form, name: event.target.value })
              }
              required
              type="text"
              value={form.name}
            />
            <TextField
              id="signup-email"
              label="Email address"
              autoComplete="email"
              onChange={(event) =>
                setForm({ ...form, email: event.target.value })
              }
              required
              type="email"
              value={form.email}
            />
            <PasswordField
              autoComplete="new-password"
              id="signup-password"
              label="Password"
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              value={form.password}
            />
            <AuthFeedback error={error} success={success} />
            <PrimaryButton
              className="form-submit"
              disabled={loading}
              type="submit"
            >
              {loading ? "Creating your space…" : "Sign up"}
            </PrimaryButton>
          </form>
          <p className="auth-footer signup-footer">
            <span className="signup-footer-desktop">
              Already have an account? <Link to="/signin">Sign in</Link>
            </span>
            <span className="signup-footer-mobile">
              <span aria-hidden="true" className="signup-divider">
                <span>or</span>
              </span>
              <Link to="/signin">Sign in</Link>
            </span>
          </p>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}

import { useState } from "react";
import { Link } from "react-router";
import { requestAuth } from "../lib/authApi";

const emptyCredentials = { email: "", password: "" };

function Brand() {
  return (
    <Link aria-label="OTIUM home" className="brand-lockup" to="/">
      <span className="brand-wordmark">OTIUM</span>
      <span className="brand-tagline">Leisure — A calmer mind.</span>
    </Link>
  );
}

function AuthFrame({ children, className = "" }) {
  return (
    <main className={`auth-page ${className}`}>
      <div className="auth-page-grain" aria-hidden="true" />
      <div className="auth-shell">
        <Brand />
        {children}
        <footer className="page-footer">Write freely, at your own pace.</footer>
      </div>
    </main>
  );
}

function FormCard({ children, className = "" }) {
  return (
    <section className={`auth-card ${className}`}>
      <div aria-hidden="true" className="ornament-corner ornament-top-left" />
      <div aria-hidden="true" className="ornament-corner ornament-top-right" />
      <div
        aria-hidden="true"
        className="ornament-corner ornament-bottom-left"
      />
      <div
        aria-hidden="true"
        className="ornament-corner ornament-bottom-right"
      />
      <div aria-hidden="true" className="auth-art-panel" />
      {children}
    </section>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="field-group">
      <label htmlFor={id}>{label}</label>
      <div className="password-control">
        <input
          autoComplete={autoComplete}
          id={id}
          name={id}
          onChange={onChange}
          required
          type={visible ? "text" : "password"}
          value={value}
        />
        <button
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="password-toggle"
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

export function Welcome() {
  return (
    <AuthFrame className="welcome-page">
      <section aria-labelledby="welcome-title" className="welcome-panel">
        <picture aria-hidden="true" className="welcome-art-picture">
          <source
            media="(max-width: 640px)"
            srcSet="/images/otium-botanical-landscape-mobile.png"
          />
          <img
            alt=""
            className="welcome-illustration"
            src="/images/otium-botanical-landscape.png"
          />
        </picture>
        <div className="welcome-copy">
          <p className="eyebrow">A little room to breathe</p>
          <h1 id="welcome-title">Welcome</h1>
          <p className="welcome-support">A calm space for your thoughts.</p>
          <p className="welcome-description">
            A private journal for reflection, clarity, and a steadier you.
          </p>
          <Link className="primary-button begin-button" to="/signup">
            Begin <span aria-hidden="true">→</span>
          </Link>
        </div>
        <p className="welcome-returning">
          Already have a space? <Link to="/signin">Sign in</Link>
        </p>
      </section>
    </AuthFrame>
  );
}

export function SignUp() {
  const [form, setForm] = useState({ name: "", ...emptyCredentials });
  const [state, setState] = useState({
    loading: false,
    error: "",
    success: "",
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setState({
        loading: false,
        error: "Please enter your name.",
        success: "",
      });
      return;
    }

    setState({ loading: true, error: "", success: "" });
    try {
      await requestAuth("/users/register", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      setForm({ name: "", ...emptyCredentials });
      setState({
        loading: false,
        error: "",
        success: "Your account is ready. Sign in to continue.",
      });
    } catch (error) {
      setState({ loading: false, error: error.message, success: "" });
    }
  };

  return (
    <AuthFrame>
      <FormCard className="signup-card">
        <div className="auth-content">
          <p className="eyebrow">A thoughtful beginning</p>
          <h1>Sign up</h1>
          <p className="auth-subtitle">Create your OTIUM account.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field-group">
              <label htmlFor="signup-name">Name</label>
              <input
                autoComplete="name"
                id="signup-name"
                maxLength={120}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                required
                type="text"
                value={form.name}
              />
            </div>
            <div className="field-group">
              <label htmlFor="signup-email">Email address</label>
              <input
                autoComplete="email"
                id="signup-email"
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                required
                type="email"
                value={form.email}
              />
            </div>
            <PasswordField
              autoComplete="new-password"
              id="signup-password"
              label="Password"
              onChange={(event) =>
                setForm({ ...form, password: event.target.value })
              }
              value={form.password}
            />
            {state.error && (
              <p className="form-message error-message" role="alert">
                {state.error}
              </p>
            )}
            {state.success && (
              <p className="form-message success-message" role="status">
                {state.success}
              </p>
            )}
            <button
              className="primary-button form-submit"
              disabled={state.loading}
              type="submit"
            >
              {state.loading ? "Creating your space…" : "Sign up"}
            </button>
          </form>
          <p className="auth-footer">
            Already have an account? <Link to="/signin">Sign in</Link>
          </p>
        </div>
      </FormCard>
    </AuthFrame>
  );
}

export function SignIn() {
  const [form, setForm] = useState(emptyCredentials);
  const [state, setState] = useState({
    loading: false,
    error: "",
    success: "",
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setState({ loading: true, error: "", success: "" });
    try {
      await requestAuth("/users/login", {
        email: form.email.trim(),
        password: form.password,
      });
      setForm({ ...emptyCredentials });
      setState({ loading: false, error: "", success: "You’re signed in." });
    } catch (error) {
      setState({ loading: false, error: error.message, success: "" });
    }
  };

  return (
    <AuthFrame>
      <FormCard className="signin-card">
        <div className="auth-content">
          <p className="eyebrow">Welcome back</p>
          <h1>Sign in</h1>
          <p className="auth-subtitle">Welcome back to OTIUM.</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field-group">
              <label htmlFor="signin-email">Email address</label>
              <input
                autoComplete="username"
                id="signin-email"
                onChange={(event) =>
                  setForm({ ...form, email: event.target.value })
                }
                required
                type="email"
                value={form.email}
              />
            </div>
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
            {state.error && (
              <p className="form-message error-message" role="alert">
                {state.error}
              </p>
            )}
            {state.success && (
              <p className="form-message success-message" role="status">
                {state.success}
              </p>
            )}
            <button
              className="primary-button form-submit"
              disabled={state.loading}
              type="submit"
            >
              {state.loading ? "Signing in…" : "Sign in"}
            </button>
          </form>
          <p className="auth-footer signin-footer">
            Your space is here when you need it.
          </p>
        </div>
      </FormCard>
    </AuthFrame>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState({
    loading: false,
    error: "",
    success: "",
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setState({ loading: true, error: "", success: "" });
    try {
      const response = await requestAuth("/users/reset", {
        email: email.trim(),
      });
      setState({
        loading: false,
        error: "",
        success:
          response.message || "If that email exists, we’ve sent a reset link.",
      });
    } catch (error) {
      setState({ loading: false, error: error.message, success: "" });
    }
  };

  return (
    <AuthFrame>
      <FormCard className="recovery-card">
        <div className="auth-content">
          <p className="eyebrow">Password recovery</p>
          <h1>Forgot password?</h1>
          <p className="auth-subtitle">
            Enter your email and we’ll send reset instructions.
          </p>
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="field-group">
              <label htmlFor="recovery-email">Email address</label>
              <input
                autoComplete="email"
                id="recovery-email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </div>
            {state.error && (
              <p className="form-message error-message" role="alert">
                {state.error}
              </p>
            )}
            {state.success && (
              <p className="form-message success-message" role="status">
                {state.success}
              </p>
            )}
            <button
              className="primary-button form-submit"
              disabled={state.loading}
              type="submit"
            >
              {state.loading ? "Sending…" : "Send reset instructions"}
            </button>
          </form>
          <p className="auth-footer">
            <Link to="/signin">Return to sign in</Link>
          </p>
        </div>
      </FormCard>
    </AuthFrame>
  );
}

export default Welcome;

import { Link } from "react-router";

function Brand() {
  return (
    <Link aria-label="OTIUM home" className="brand-lockup" to="/">
      <span className="brand-wordmark">OTIUM</span>
      <span className="brand-tagline">Leisure — A calmer mind.</span>
    </Link>
  );
}

export default function AuthLayout({ children, className = "" }) {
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

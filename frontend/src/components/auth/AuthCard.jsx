export default function AuthCard({ children, className = "" }) {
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

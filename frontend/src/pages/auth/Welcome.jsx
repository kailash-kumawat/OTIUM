import { Link } from "react-router";
import AuthLayout from "../../layouts/AuthLayout";

export default function Welcome() {
  return (
    <AuthLayout className="welcome-page">
      <section aria-labelledby="welcome-title" className="welcome-panel">
        <picture aria-hidden="true" className="welcome-art-picture">
          <source
            media="(max-width: 640px)"
            srcSet="/images/otium-welcome-mobile.png"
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
        <div className="welcome-mobile-copy">
          <h1>
            Leisure —<br />A calmer mind.
          </h1>
          <p>
            A little space to notice
            <br />
            what matters.
          </p>
          <Link className="primary-button begin-button" to="/signup">
            Begin
          </Link>
        </div>
        <p className="welcome-returning">
          Already have a space? <Link to="/signin">Sign in</Link>
        </p>
      </section>
    </AuthLayout>
  );
}

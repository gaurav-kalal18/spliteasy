import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

// One page for both /login and /register.
export default function AuthPage({ mode }) {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // After logging in, go back to the page they were trying to open.
  const goTo = location.state && location.state.from ? location.state.from.pathname : "/";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (isRegister && name.trim() === "") {
      setError("Enter your name.");
      return;
    }
    if (email.trim() === "") {
      setError("Enter your email.");
      return;
    }
    if (password === "") {
      setError("Enter your password.");
      return;
    }
    if (isRegister && password.length < 6) {
      setError("Choose a password with at least 6 characters.");
      return;
    }

    setSaving(true);
    try {
      if (isRegister) {
        await register(name.trim(), email.trim(), password);
      } else {
        await login(email.trim(), password);
      }
      navigate(goTo, { replace: true });
    } catch (problem) {
      setError(problem.message);
      setSaving(false);
    }
  }

  return (
    <div className="page auth-page">
      <p className="brand">
        <span className="brand-mark" aria-hidden="true" />
        SplitEasy
      </p>

      <section className="card auth-card">
        <h1 className="auth-title">{isRegister ? "Create your account" : "Welcome back"}</h1>
        <p className="auth-sub">
          {isRegister
            ? "Keep your groups and expenses private to you."
            : "Log in to see your groups."}
        </p>

        <form onSubmit={handleSubmit} className="form-fields" noValidate>
          {isRegister && (
            <div className="field">
              <label htmlFor="auth-name">Your name</label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isRegister ? "new-password" : "current-password"}
            />
            {isRegister && <p className="field-hint">At least 6 characters.</p>}
          </div>

          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? "Please wait..." : isRegister ? "Create account" : "Log in"}
          </button>
        </form>

        {error && (
          <p className="message error" role="alert">
            {error}
          </p>
        )}

        <p className="auth-switch">
          {isRegister ? (
            <>
              Already have an account? <Link to="/login">Log in</Link>
            </>
          ) : (
            <>
              New here? <Link to="/register">Create an account</Link>
            </>
          )}
        </p>
      </section>
    </div>
  );
}

import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import Loading from "./Loading.jsx";

// Wraps a page that needs a login. Logged-out visitors go to /login.
export function RequireLogin({ children }) {
  const { status, errorMessage, retry } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className="page">
        <Loading message="Checking your login..." />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="page">
        <section className="card state-card" role="alert">
          <h2>Can't reach the server</h2>
          <p>{errorMessage}</p>
          <button type="button" className="button button-primary" onClick={retry}>
            Try again
          </button>
        </section>
      </div>
    );
  }

  if (status !== "in") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

// Wraps the login and register pages. Someone who is already in goes home.
export function RedirectIfLoggedIn({ children }) {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="page">
        <Loading message="Checking your login..." />
      </div>
    );
  }
  if (status === "in") {
    return <Navigate to="/" replace />;
  }
  return children;
}

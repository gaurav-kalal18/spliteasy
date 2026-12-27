import { Link } from "react-router-dom";
import { useAuth } from "../auth.jsx";

export default function AppHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="app-bar">
      <Link to="/" className="brand">
        <span className="brand-mark" aria-hidden="true" />
        SplitEasy
      </Link>
      {user && (
        <div className="app-bar-user">
          <span className="app-bar-name">{user.name}</span>
          <button type="button" className="text-button" onClick={logout}>
            Log out
          </button>
        </div>
      )}
    </header>
  );
}

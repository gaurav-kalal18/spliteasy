import { Routes, Route, Navigate } from "react-router-dom";
import { RequireLogin, RedirectIfLoggedIn } from "./components/RouteGuards.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import GroupsPage from "./pages/GroupsPage.jsx";
import GroupPage from "./pages/GroupPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfLoggedIn>
            <AuthPage mode="login" />
          </RedirectIfLoggedIn>
        }
      />
      <Route
        path="/register"
        element={
          <RedirectIfLoggedIn>
            <AuthPage mode="register" />
          </RedirectIfLoggedIn>
        }
      />
      <Route
        path="/"
        element={
          <RequireLogin>
            <GroupsPage />
          </RequireLogin>
        }
      />
      <Route
        path="/groups/:groupId"
        element={
          <RequireLogin>
            <GroupPage />
          </RequireLogin>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

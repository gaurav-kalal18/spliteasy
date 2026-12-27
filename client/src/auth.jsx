import { createContext, useContext, useEffect, useState } from "react";
import {
  getToken,
  saveToken,
  clearToken,
  setSessionExpiredHandler,
  fetchMe,
  login as loginOnServer,
  register as registerOnServer,
} from "./api.js";

const AuthContext = createContext(null);

// status is one of:
//   "loading" - checking a saved token with the server
//   "in"      - logged in
//   "out"     - logged out
//   "error"   - could not check (the server is down)
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(getToken() ? "loading" : "out");
  const [errorMessage, setErrorMessage] = useState("");

  async function checkSavedLogin() {
    if (!getToken()) {
      setStatus("out");
      return;
    }

    setStatus("loading");
    try {
      const me = await fetchMe();
      setUser(me);
      setStatus("in");
    } catch (error) {
      if (error.status === 401) {
        clearToken();
        setStatus("out");
      } else {
        setErrorMessage(error.message);
        setStatus("error");
      }
    }
  }

  useEffect(() => {
    // If the server ever answers 401, log out right away.
    setSessionExpiredHandler(() => {
      setUser(null);
      setStatus("out");
    });
    checkSavedLogin();
  }, []);

  async function login(email, password) {
    const result = await loginOnServer(email, password);
    saveToken(result.token);
    setUser(result.user);
    setStatus("in");
  }

  async function register(name, email, password) {
    const result = await registerOnServer(name, email, password);
    saveToken(result.token);
    setUser(result.user);
    setStatus("in");
  }

  function logout() {
    clearToken();
    setUser(null);
    setStatus("out");
  }

  const value = {
    user: user,
    status: status,
    errorMessage: errorMessage,
    login: login,
    register: register,
    logout: logout,
    retry: checkSavedLogin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

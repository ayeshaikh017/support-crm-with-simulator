import { useEffect, useState } from "react";
import api, { TOKEN_KEY, LOGOUT_EVENT } from "../services/api";
import { AuthContext } from "./authContext";

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Only wait for the server if there is a saved token to check.
  const [checking, setChecking] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  useEffect(() => {
    const handleLogout = () => setUser(null);
    window.addEventListener(LOGOUT_EVENT, handleLogout);

    if (localStorage.getItem(TOKEN_KEY)) {
      api
        .get("/auth/me")
        .then((response) => setUser(response.data.user))
        .catch((error) => console.error("Session check failed:", error))
        .finally(() => setChecking(false));
    }

    return () => window.removeEventListener(LOGOUT_EVENT, handleLogout);
  }, []);

  const saveSession = ({ token, user }) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(user);
  };

  const login = async (email, password) => {
    const response = await api.post("/auth/login", { email, password });
    saveSession(response.data);
  };

  const startDemo = async () => {
    const response = await api.post("/auth/demo");
    saveSession(response.data);
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    // A full page load, so the next user does not return to this user's page.
    window.location.assign("/login");
  };

  return (
    <AuthContext.Provider value={{ user, checking, login, startDemo, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export default AuthProvider;

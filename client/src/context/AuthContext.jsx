import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import * as authService from "../api/authService.js";
import { tokenStore } from "../api/http.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // "loading" is true while we check a saved token with the server (prevents a flash of "logged out")
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  // On first load: if a token is saved, ask the backend who it belongs to
  useEffect(() => {
    if (!tokenStore.get()) return;
    authService
      .getMe()
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false));
  }, []);

  // The axios interceptor fires this event when the server rejects our token (expired etc.)
  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener("one8:unauthorized", onUnauthorized);
    return () => window.removeEventListener("one8:unauthorized", onUnauthorized);
  }, []);

  const handleAuthResponse = ({ token, user: u }) => {
    tokenStore.set(token);
    setUser(u);
    return u;
  };

  const login = useCallback(async (credentials) => handleAuthResponse(await authService.login(credentials)), []);
  const register = useCallback(async (data) => handleAuthResponse(await authService.register(data)), []);
  // Logout = forget the token. (JWTs are stateless, there is nothing to delete on the server.)
  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  const value = useMemo(
    () => ({ user, loading, isAdmin: user?.role === "admin", login, register, logout, setUser }),
    [user, loading, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

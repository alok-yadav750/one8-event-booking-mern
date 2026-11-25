import axios from "axios";

const TOKEN_KEY = "one8_token";

// The JWT is kept in localStorage so the user stays logged in after a page refresh
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* storage blocked */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* storage blocked */ } },
};

// ONE axios instance used by every service file.
// In development "/api" is forwarded by the Vite proxy to http://127.0.0.1:5000
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 15000 });

// Request interceptor: automatically attach "Authorization: Bearer <token>" to every request
http.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor: if the server says "401 invalid/expired token" while we hold a token, log the user out
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event("one8:unauthorized"));
    }
    return Promise.reject(error);
  }
);

// Turns any axios error into a readable message for the UI
export const getErrorMessage = (err) => {
  if (err.response?.data?.message) return err.response.data.message;
  if (err.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
  if (err.request) return "Cannot reach the server. Is the backend running?";
  return err.message || "Something went wrong";
};

// Field-level errors from express-validator: { email: "Please enter a valid email", ... }
export const getFieldErrors = (err) =>
  Object.fromEntries((err.response?.data?.errors || []).map((e) => [e.field, e.message]));

export default http;

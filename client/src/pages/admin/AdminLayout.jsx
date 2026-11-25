import { NavLink, Outlet } from "react-router-dom";
import { useDocumentTitle } from "../../hooks/index.js";

export default function AdminLayout() {
  useDocumentTitle("Admin");
  return (
    <div className="container">
      <div className="admin-shell">
        <nav className="admin-nav" aria-label="Admin sections">
          <NavLink to="/admin" end>📊 Dashboard</NavLink>
          <NavLink to="/admin/events">🎫 Events</NavLink>
          <NavLink to="/admin/bookings">📋 Bookings</NavLink>
          <NavLink to="/admin/messages">✉️ Messages</NavLink>
        </nav>
        <section aria-live="polite"><Outlet /></section>
      </div>
    </div>
  );
}

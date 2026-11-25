import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import ImageWithFallback from "./ImageWithFallback.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

const LOGO = "https://mir-s3-cdn-cf.behance.net/projects/404/711f3d168378557.64393ee106a34.jpg"; // original One8 logo

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]); // close the mobile menu after navigating

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <Link to="/" className="logo" aria-label="One8 Events home">
          <ImageWithFallback src={LOGO} alt="One8 logo" loading="eager" />
        </Link>

        <button className="nav-toggle" aria-expanded={open} aria-controls="nav-menu" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}>
          {open ? "✕" : "☰"}
        </button>

        <div id="nav-menu" className={`nav-menu ${open ? "open" : ""}`}>
          <ul className="nav-links">
            <li><NavLink to="/" end>Home</NavLink></li>
            <li><NavLink to="/about">About</NavLink></li>
            <li><NavLink to="/contact">Contact</NavLink></li>
            <li><NavLink to="/others">Others</NavLink></li>
            {user && <li><NavLink to="/bookings">My Bookings</NavLink></li>}
            {isAdmin && <li><NavLink to="/admin">Admin</NavLink></li>}
          </ul>

          <div className="nav-actions">
            <button className="theme-btn" onClick={toggleTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
              {theme === "dark" ? "☀️ Light Mode" : "🌙 Dark Mode"}
            </button>
            {user ? (
              <>
                <Link className="nav-user" to="/profile">👤 {user.name.split(" ")[0]}</Link>
                <button className="btn btn-sm btn-light" onClick={handleLogout}>Logout</button>
              </>
            ) : (
              <>
                <Link className="btn btn-sm btn-light" to="/login">Login</Link>
                <Link className="btn btn-sm btn-ghost" style={{ border: "2px solid rgba(255,255,255,.7)" }} to="/register">Sign up</Link>
              </>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Footer() {
  const { user } = useAuth();
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <h4>One8 Event Booking Platform</h4>
          <p>Discover and book music concerts, sports tournaments and shopping events - all in one place.</p>
          <p style={{ fontSize: "0.85rem" }}>A student MERN-stack project. Not officially affiliated with the One8 brand.</p>
        </div>
        <div>
          <h4>Explore</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/?category=Music#events">🎵 Music</Link></li>
            <li><Link to="/?category=Sports#events">🏏 Sports</Link></li>
            <li><Link to="/?category=Shopping#events">🛍 Shopping</Link></li>
          </ul>
        </div>
        <div>
          <h4>Help</h4>
          <ul>
            <li><Link to="/others#faq">FAQ</Link></li>
            <li><Link to="/others#help">Help Centre</Link></li>
            <li><Link to="/others#terms">Terms &amp; Conditions</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
          </ul>
        </div>
        <div>
          <h4>Account</h4>
          <ul>
            {user ? (
              <>
                <li><Link to="/bookings">My Bookings</Link></li>
                <li><Link to="/profile">Profile</Link></li>
              </>
            ) : (
              <>
                <li><Link to="/login">Login</Link></li>
                <li><Link to="/register">Create account</Link></li>
              </>
            )}
            <li><Link to="/about">About One8 Events</Link></li>
          </ul>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} One8 Event Booking Platform. All rights reserved.</div>
    </footer>
  );
}

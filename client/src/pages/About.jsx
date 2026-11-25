import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/index.js";

const FEATURES = [
  { icon: "🔎", title: "Discover events", text: "Search by name, filter by Music, Sports or Shopping and sort by date or price." },
  { icon: "🎟️", title: "Book in seconds", text: "Choose your tickets, confirm, and receive a unique booking reference instantly." },
  { icon: "📊", title: "Live availability", text: "Ticket counts update the moment someone books or cancels, so you always see the real number." },
  { icon: "👤", title: "Your own account", text: "Register, log in securely and see your booking history in one place." },
  { icon: "🛠️", title: "Organiser tools", text: "Admins add and edit events, manage bookings and follow sales analytics." },
  { icon: "📱", title: "Works everywhere", text: "A responsive design with light and dark modes for phone, tablet and desktop." },
];

export default function About() {
  useDocumentTitle("About");
  return (
    <div className="container section">
      <div className="wide-narrow">
        <h1>About One8 Event Booking Platform</h1>
        <p className="lead muted" style={{ fontSize: "1.15rem" }}>
          One8 brings concerts, sports tournaments and shopping events together in one simple place to discover and book.
        </p>
        <h2>Our purpose</h2>
        <p>
          Finding and booking tickets should be quick and trustworthy. The platform lets fans explore upcoming events, see exactly how many tickets are left,
          and secure their seats with a single form. Organisers get a dashboard to publish events and keep track of bookings and sales.
        </p>
        <h2>How it works</h2>
        <ol>
          <li><b>Browse</b> upcoming events or search for one by name.</li>
          <li><b>Sign in</b> (or create a free account) and choose how many tickets you need.</li>
          <li><b>Confirm</b> - you instantly get a booking reference such as <span className="ref">ONE8-7K2M9QXA</span>.</li>
          <li><b>Manage</b> your bookings any time from <Link to="/bookings">My Bookings</Link>, including cancellations.</li>
        </ol>
      </div>

      <h2 className="center" style={{ marginTop: 32 }}>Features</h2>
      <div className="feature-grid">
        {FEATURES.map((f) => (
          <div className="feature" key={f.title}>
            <div className="icon" aria-hidden="true">{f.icon}</div>
            <h3>{f.title}</h3>
            <p className="muted" style={{ margin: 0 }}>{f.text}</p>
          </div>
        ))}
      </div>

      <div className="wide-narrow" style={{ marginTop: 32 }}>
        <h2>Payments</h2>
        <p>
          This version does not process online payments. A booking is <b>confirmed</b> and shown as <b>unpaid</b>; the organiser records payment separately.
          Online payments may be added in the future.
        </p>
        <h2>About this project</h2>
        <p>
          One8 Event Booking Platform is a student project built with the MERN stack (MongoDB, Express.js, React and Node.js). It is inspired by the One8 sports and
          lifestyle brand but is <b>not an official One8 product</b>.
        </p>
        <p><Link className="btn" to="/#events">Explore events</Link> <Link className="btn btn-outline" to="/contact">Contact us</Link></p>
      </div>
    </div>
  );
}

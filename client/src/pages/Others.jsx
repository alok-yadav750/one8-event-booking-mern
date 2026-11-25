import { Link } from "react-router-dom";
import { useDocumentTitle } from "../hooks/index.js";

const FAQ = [
  ["How do I book tickets?", "Open an event, choose the number of tickets, check your name and email, and press Confirm Booking. You need to be logged in. You will get a booking reference straight away."],
  ["Do I have to pay online?", "No. This platform does not take online payments. Bookings are confirmed and shown as unpaid; payment is settled offline with the organiser."],
  ["How many tickets can I book?", "Up to 10 tickets per event per account, as long as tickets are still available."],
  ["Can I cancel a booking?", "Yes. Open My Bookings and press Cancel on a confirmed booking, any time before the event starts. The tickets go back on sale immediately."],
  ["Why can't I book an event?", "The event may be sold out, may have already started, or you may not be logged in."],
  ["I forgot my password. What now?", "Password reset by email is not available yet. Please use the Contact page and we will help you."],
];

const HELP = [
  ["🎟 Booking help", "Find an event, press Book Now, and complete the form. Your booking appears under My Bookings and the reference number is your proof of booking."],
  ["❌ Cancelling", "Go to My Bookings, choose the booking and press Cancel. Cancelled tickets cannot be restored by you, but you can book again if tickets remain."],
  ["👤 Your account", "Use the Profile page to change your name or password. Use Logout in the top menu when using a shared computer."],
  ["✉️ Still stuck?", null],
];

const TERMS = [
  ["1. Using the platform", "By creating an account or booking tickets you agree to these terms. You must provide accurate name and email details."],
  ["2. Bookings", "A booking is confirmed when you receive a booking reference. Each account may hold up to 10 tickets per event. Ticket availability is limited and shown live."],
  ["3. Payments", "No online payment is collected on this platform. Prices shown are set by the organiser and any payment is arranged offline. A booking marked unpaid has not been paid for."],
  ["4. Cancellations", "You may cancel a confirmed booking before the event starts. Refunds, if any payment was made offline, are decided by the organiser."],
  ["5. Event changes", "Organisers may change event details or cancel an event. We will try to inform affected customers using the email address on the booking."],
  ["6. Your data", "We store your name, email and booking history to run the service. Passwords are stored only as secure hashes. We do not sell your data."],
  ["7. Acceptable use", "Do not attempt to disrupt the service, access other people's bookings or use automated tools to book tickets."],
];

export default function Others() {
  useDocumentTitle("FAQ, Help & Terms");
  return (
    <div className="container section">
      <div className="wide-narrow">
        <h1>Help &amp; Information</h1>
        <div className="others-nav">
          <a className="btn btn-outline btn-sm" href="#faq">FAQ</a>
          <a className="btn btn-outline btn-sm" href="#help">Help Centre</a>
          <a className="btn btn-outline btn-sm" href="#terms">Terms &amp; Conditions</a>
        </div>

        <section id="faq" style={{ scrollMarginTop: 90 }}>
          <h2>Frequently asked questions</h2>
          <div className="accordion">
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        <section id="help" style={{ scrollMarginTop: 90, marginTop: 40 }}>
          <h2>Help Centre</h2>
          <div className="stack">
            {HELP.map(([title, text]) => (
              <div className="panel" key={title}>
                <h3 style={{ marginBottom: 6 }}>{title}</h3>
                {text ? <p style={{ margin: 0 }}>{text}</p> : <p style={{ margin: 0 }}>Send us a message on the <Link to="/contact">Contact page</Link> and include your booking reference if you have one.</p>}
              </div>
            ))}
          </div>
        </section>

        <section id="terms" className="legal" style={{ scrollMarginTop: 90, marginTop: 40 }}>
          <h2>Terms &amp; Conditions</h2>
          <p className="muted">Last updated: November 2026. These are sample terms written for a student project and should be replaced by proper legal text before real-world use.</p>
          {TERMS.map(([title, text]) => (
            <div key={title}><h3>{title}</h3><p>{text}</p></div>
          ))}
        </section>
      </div>
    </div>
  );
}

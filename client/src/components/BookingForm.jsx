import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FormField from "./FormField.jsx";
import { createBooking } from "../api/bookingService.js";
import { getErrorMessage, getFieldErrors } from "../api/http.js";
import { useAuth } from "../context/AuthContext.jsx";
import { availability, formatMoney } from "../utils/format.js";
import { runValidators, validateEmail, validateName } from "../utils/validators.js";

// The booking panel shown on the event details page.
// Flow: validate in the browser -> POST /api/bookings -> server re-validates, checks stock, saves -> show confirmation page.
export default function BookingForm({ event, onBooked }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const avail = availability(event);
  const maxTickets = Math.max(1, Math.min(10, event.availableTickets));

  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", tickets: 1 });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  // availability can change while the page is open: never let the selected number exceed what is left
  const tickets = Math.min(Number(form.tickets) || 1, maxTickets);

  if (!avail.bookable) {
    return <div className="alert alert-info" role="status">{avail.label === "Ended" ? "This event has ended. Booking is closed." : "Sorry, this event is sold out."}</div>;
  }
  if (!user) {
    return (
      <div className="stack">
        <p>Please log in to book tickets for this event.</p>
        <Link className="btn btn-block" to="/login" state={{ from: location.pathname + "#book" }}>Login to book</Link>
        <p className="muted center" style={{ margin: 0 }}>New here? <Link to="/register" state={{ from: location.pathname + "#book" }}>Create a free account</Link></p>
      </div>
    );
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return; // blocks double-clicks
    const found = runValidators(form, {
      name: validateName,
      email: validateEmail,
      tickets: () => (maxTickets < 1 ? "No tickets left" : ""),
    });
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setServerError("");
    try {
      const booking = await createBooking({ eventId: event._id, name: form.name.trim(), email: form.email.trim(), tickets });
      onBooked?.();
      navigate(`/bookings/${booking._id}`, { state: { justBooked: true } });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      onBooked?.(); // refresh availability (it may have changed while the user was typing)
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FormField label="Full name" name="name" value={form.name} onChange={handleChange} error={errors.name} autoComplete="name" required />
      <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" required />
      <FormField label={`Tickets (max ${maxTickets})`} name="tickets" as="select" value={tickets} onChange={handleChange} error={errors.tickets}>
        {Array.from({ length: maxTickets }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
      </FormField>

      <div className="total-row">
        <span>Total</span>
        <span>{event.price ? formatMoney(event.price * tickets) : "Free"}</span>
      </div>

      {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}

      <button className="btn btn-block" type="submit" disabled={saving}>{saving ? "Booking..." : "Confirm Booking"}</button>
      <p className="field-hint" style={{ marginTop: 10 }}>
        No online payment is taken. Your booking is <b>confirmed</b> and marked <b>unpaid</b>; payment is handled offline by the organiser.
      </p>
    </form>
  );
}

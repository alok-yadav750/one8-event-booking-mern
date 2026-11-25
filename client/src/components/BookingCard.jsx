import { Link } from "react-router-dom";
import ImageWithFallback from "./ImageWithFallback.jsx";
import StatusBadge from "./StatusBadge.jsx";
import { formatDateTime, formatMoney, isPast } from "../utils/format.js";

export default function BookingCard({ booking, onCancel, busy }) {
  const ev = booking.event;
  const canCancel = booking.status === "confirmed" && ev && !isPast(ev.date);
  return (
    <article className="booking-item">
      <ImageWithFallback className="thumb" src={ev?.image} alt="" />
      <div>
        <h3>{ev ? <Link to={`/events/${ev._id}`}>{ev.title}</Link> : "Event no longer available"}</h3>
        <div className="muted" style={{ fontSize: "0.92rem" }}>
          {ev && <>📅 {formatDateTime(ev.date)} · 📍 {[ev.venue, ev.city].filter(Boolean).join(", ")}<br /></>}
          🎟 {booking.tickets} ticket(s) · {formatMoney(booking.totalAmount)} · {booking.name}
        </div>
        <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span className="ref">{booking.reference}</span>
          <StatusBadge value={booking.status} />
          {booking.status !== "cancelled" && <StatusBadge value={booking.paymentStatus} />}
        </div>
      </div>
      <div className="row-actions">
        <Link className="btn btn-sm btn-outline" to={`/bookings/${booking._id}`}>View</Link>
        {canCancel && (
          <button className="btn btn-sm btn-danger" disabled={busy} onClick={() => onCancel(booking)}>
            {busy ? "Cancelling..." : "Cancel"}
          </button>
        )}
      </div>
    </article>
  );
}

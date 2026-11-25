import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import Spinner from "../components/Spinner.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { cancelBooking, getBooking } from "../api/bookingService.js";
import { getErrorMessage } from "../api/http.js";
import { useDocumentTitle, useFetch } from "../hooks/index.js";
import { formatDateTime, formatMoney, isPast } from "../utils/format.js";

// Booking confirmation / receipt. Opened right after booking (state.justBooked) or from My Bookings.
export default function BookingDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { data: booking, loading, error, reload } = useFetch(() => getBooking(id), [id]);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  useDocumentTitle(booking ? `Booking ${booking.reference}` : "Booking");

  if (loading) return <div className="container section"><Spinner label="Loading booking..." /></div>;
  if (error) {
    return (
      <div className="container section">
        <ErrorMessage error={error} onRetry={reload} />
        <Link className="btn btn-outline" to="/bookings">← My bookings</Link>
      </div>
    );
  }

  const ev = booking.event;
  const canCancel = booking.status === "confirmed" && ev && !isPast(ev.date);

  const handleCancel = async () => {
    if (!window.confirm("Cancel this booking? Your tickets will be released.")) return;
    setBusy(true);
    setActionError("");
    try { await cancelBooking(booking._id); reload(); } catch (err) { setActionError(getErrorMessage(err)); } finally { setBusy(false); }
  };

  return (
    <div className="container section">
      <div className="wide-narrow">
        {location.state?.justBooked && booking.status === "confirmed" ? (
          <div className="confirm-box" role="status">
            <div style={{ fontSize: "2.4rem" }} aria-hidden="true">🎉</div>
            <h1>Booking confirmed!</h1>
            <p>Keep this reference number - you will need it at the venue.</p>
            <div className="ref-big">{booking.reference}</div>
          </div>
        ) : (
          <div className="toolbar">
            <h1 style={{ margin: 0 }}>Booking details</h1>
            <span className="ref" style={{ fontSize: "1.2rem" }}>{booking.reference}</span>
          </div>
        )}

        {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
        {booking.status === "cancelled" && <div className="alert alert-info" role="status">This booking was cancelled{booking.cancelledAt ? ` on ${formatDateTime(booking.cancelledAt)}` : ""}. The tickets were released.</div>}

        <div className="panel">
          {ev && <ImageWithFallback className="details-image" src={ev.image} alt={ev.title} style={{ marginBottom: 16 }} />}
          <h2 style={{ marginBottom: 4 }}>{ev ? <Link to={`/events/${ev._id}`}>{ev.title}</Link> : "Event no longer available"}</h2>
          {ev && <p className="muted">📅 {formatDateTime(ev.date)} · 📍 {[ev.venue, ev.city].filter(Boolean).join(", ")}</p>}

          <ul className="facts">
            <li><span className="k">Booked by</span><span className="v">{booking.name}</span></li>
            <li><span className="k">Email</span><span className="v" style={{ wordBreak: "break-all" }}>{booking.email}</span></li>
            <li><span className="k">Tickets</span><span className="v">{booking.tickets} × {formatMoney(booking.unitPrice)}</span></li>
            <li><span className="k">Total amount</span><span className="v">{booking.totalAmount ? formatMoney(booking.totalAmount) : "Free"}</span></li>
            <li><span className="k">Booking status</span><span className="v"><StatusBadge value={booking.status} /></span></li>
            <li><span className="k">Payment</span><span className="v">{booking.status === "cancelled" ? "-" : <StatusBadge value={booking.paymentStatus} />}</span></li>
          </ul>

          {booking.paymentStatus === "unpaid" && booking.status !== "cancelled" && booking.totalAmount > 0 && (
            <div className="alert alert-info">No online payment was taken. Your seats are reserved; payment is settled offline with the organiser.</div>
          )}
          <p className="field-hint">Booked on {formatDateTime(booking.createdAt)}</p>

          <div className="row-actions">
            <Link className="btn" to="/bookings">My bookings</Link>
            <Link className="btn btn-outline" to="/#events">Browse more events</Link>
            {canCancel && <button className="btn btn-danger" disabled={busy} onClick={handleCancel}>{busy ? "Cancelling..." : "Cancel booking"}</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

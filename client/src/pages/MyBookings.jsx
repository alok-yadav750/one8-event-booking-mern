import { useState } from "react";
import { Link } from "react-router-dom";
import BookingCard from "../components/BookingCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import Pagination from "../components/Pagination.jsx";
import Spinner from "../components/Spinner.jsx";
import { cancelBooking, getMyBookings } from "../api/bookingService.js";
import { getErrorMessage } from "../api/http.js";
import { useDocumentTitle, useFetch } from "../hooks/index.js";

export default function MyBookings() {
  useDocumentTitle("My Bookings");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");

  const { data, loading, error, reload } = useFetch(() => getMyBookings({ page, limit: 6, status }), [page, status]);

  const handleCancel = async (booking) => {
    if (!window.confirm(`Cancel booking ${booking.reference}? Your ${booking.tickets} ticket(s) will be released.`)) return;
    setBusyId(booking._id);
    setActionError("");
    try {
      await cancelBooking(booking._id);
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="container section">
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>My Bookings</h1>
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All bookings</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
      {loading && <Spinner label="Loading your bookings..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={reload} />}
      {!loading && !error && data.data.length === 0 && (
        <EmptyState icon="🎟️" title={status ? `No ${status} bookings` : "You have no bookings yet"}>
          <p>Find an event you like and book your first ticket.</p>
          <Link className="btn" to="/#events">Browse events</Link>
        </EmptyState>
      )}
      {!loading && !error && data.data.length > 0 && (
        <>
          <div className="booking-list">
            {data.data.map((b) => <BookingCard key={b._id} booking={b} onCancel={handleCancel} busy={busyId === b._id} />)}
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </>
      )}
    </div>
  );
}

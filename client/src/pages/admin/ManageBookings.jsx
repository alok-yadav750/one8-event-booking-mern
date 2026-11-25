import { useState } from "react";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import { getAllBookings, updateBooking } from "../../api/adminService.js";
import { getErrorMessage } from "../../api/http.js";
import { useDebounce, useFetch } from "../../hooks/index.js";
import { formatDateTime, formatMoney } from "../../utils/format.js";

export default function ManageBookings() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [busyId, setBusyId] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  const { data, loading, error, reload } = useFetch(() => getAllBookings({ page, limit: 10, status, search: debounced }), [page, status, debounced]);

  const change = async (booking, changes) => {
    setBusyId(booking._id);
    setMessage({ type: "", text: "" });
    try {
      await updateBooking(booking._id, changes);
      setMessage({ type: "success", text: `Booking ${booking.reference} updated.` });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err) });
      reload(); // put the dropdown back to the real value
    } finally {
      setBusyId("");
    }
  };

  return (
    <>
      <h1>Bookings</h1>
      <div className="toolbar">
        <input className="grow" type="search" placeholder="Search by reference, name or email..." aria-label="Search bookings" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      {message.text && <div className={`alert alert-${message.type === "error" ? "error" : "success"}`} role="status">{message.text}</div>}

      {loading && <Spinner label="Loading bookings..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={reload} />}
      {!loading && !error && data.data.length === 0 && <EmptyState icon="📋" title="No bookings found" />}
      {!loading && !error && data.data.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Reference</th><th>Event</th><th>Customer</th><th>Tickets</th><th>Amount</th><th>Status</th><th>Payment</th><th>Booked</th></tr></thead>
              <tbody>
                {data.data.map((b) => (
                  <tr key={b._id}>
                    <td className="ref">{b.reference}</td>
                    <td>{b.event?.title || <span className="muted">deleted event</span>}</td>
                    <td>{b.name}<br /><span className="muted">{b.email}</span></td>
                    <td>{b.tickets}</td>
                    <td>{formatMoney(b.totalAmount)}</td>
                    <td>
                      <select aria-label={`Status of ${b.reference}`} value={b.status} disabled={busyId === b._id} onChange={(e) => change(b, { status: e.target.value })}>
                        <option value="confirmed">Confirmed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td>
                      <select aria-label={`Payment of ${b.reference}`} value={b.paymentStatus} disabled={busyId === b._id || b.status === "cancelled"} onChange={(e) => change(b, { paymentStatus: e.target.value })}>
                        <option value="unpaid">Unpaid</option><option value="paid">Paid</option>
                      </select>
                    </td>
                    <td>{formatDateTime(b.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </>
      )}
    </>
  );
}

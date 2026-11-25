import { Link } from "react-router-dom";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Spinner from "../../components/Spinner.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { getStats } from "../../api/adminService.js";
import { useFetch } from "../../hooks/index.js";
import { formatDateTime, formatMoney } from "../../utils/format.js";

const Stat = ({ label, value, note }) => (
  <div className="stat">
    <div className="label">{label}</div>
    <div className="value">{value}</div>
    {note && <div className="muted" style={{ fontSize: "0.8rem" }}>{note}</div>}
  </div>
);

export default function Dashboard() {
  const { data: s, loading, error, reload } = useFetch(getStats, []);
  if (loading) return <Spinner label="Loading dashboard..." />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const maxCat = Math.max(1, ...s.byCategory.map((c) => c.bookedValue));
  const maxTop = Math.max(1, ...s.topEvents.map((t) => t.tickets));

  return (
    <>
      <h1>Dashboard</h1>
      <div className="stat-grid">
        <Stat label="Total events" value={s.totalEvents} />
        <Stat label="Total bookings" value={s.totalBookings} note={`${s.bookingsByStatus.cancelled || 0} cancelled`} />
        <Stat label="Registered users" value={s.totalUsers} />
        <Stat label="Tickets sold" value={s.ticketsSold} note="confirmed + completed" />
        <Stat label="Booked value" value={formatMoney(s.bookedValue)} note="price × tickets, active bookings" />
        <Stat label="Payment collected" value={formatMoney(s.paidValue)} note="bookings marked Paid" />
      </div>
      {s.unreadMessages > 0 && <div className="alert alert-info">You have {s.unreadMessages} unread message(s). <Link to="/admin/messages">Read them</Link></div>}

      <div className="two-col">
        <div className="panel">
          <h2 style={{ fontSize: "1.15rem" }}>Booked value by category</h2>
          {s.byCategory.length === 0 && <p className="muted">No bookings yet.</p>}
          {s.byCategory.map((c) => (
            <div className="bar-row" key={c.category}>
              <span>{c.category}</span>
              <div className="bar" role="img" aria-label={`${c.category}: ${formatMoney(c.bookedValue)}`}><span style={{ width: `${(c.bookedValue / maxCat) * 100}%` }} /></div>
              <span>{formatMoney(c.bookedValue)}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <h2 style={{ fontSize: "1.15rem" }}>Top events by tickets sold</h2>
          {s.topEvents.length === 0 && <p className="muted">No bookings yet.</p>}
          {s.topEvents.map((t) => (
            <div className="bar-row" key={t._id} style={{ gridTemplateColumns: "1fr 90px auto" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={t.title}>{t.title}</span>
              <div className="bar"><span style={{ width: `${(t.tickets / maxTop) * 100}%` }} /></div>
              <span>{t.tickets}</span>
            </div>
          ))}
        </div>
      </div>

      <h2 style={{ marginTop: 28, fontSize: "1.15rem" }}>Recent bookings</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Reference</th><th>Event</th><th>Customer</th><th>Tickets</th><th>Status</th><th>When</th></tr></thead>
          <tbody>
            {s.recentBookings.length === 0 && <tr><td colSpan="6" className="muted">No bookings yet.</td></tr>}
            {s.recentBookings.map((b) => (
              <tr key={b._id}>
                <td className="ref">{b.reference}</td><td>{b.event?.title || "-"}</td><td>{b.user?.name || b.name}</td><td>{b.tickets}</td>
                <td><StatusBadge value={b.status} /></td><td>{formatDateTime(b.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="field-hint" style={{ marginTop: 12 }}>This platform has no online payment gateway. “Booked value” is what bookings are worth; “Payment collected” only counts bookings you mark as Paid.</p>
    </>
  );
}

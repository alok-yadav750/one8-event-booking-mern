import { useState } from "react";
import { Link } from "react-router-dom";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import ImageWithFallback from "../../components/ImageWithFallback.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import { deleteEvent, listEvents } from "../../api/eventService.js";
import { getErrorMessage } from "../../api/http.js";
import { useDebounce, useFetch } from "../../hooks/index.js";
import { formatDateTime, formatPrice, isPast } from "../../utils/format.js";

export default function ManageEvents() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 400);
  const [message, setMessage] = useState({ type: "", text: "" });

  // upcoming:false => the admin sees past events too
  const { data, loading, error, reload } = useFetch(() => listEvents({ upcoming: "false", search: debounced, page, limit: 8, sort: "-date" }), [debounced, page]);

  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.title}"? This cannot be undone.`)) return;
    try {
      await deleteEvent(event._id);
      setMessage({ type: "success", text: `"${event.title}" was deleted.` });
      reload();
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err) });
    }
  };

  return (
    <>
      <div className="toolbar">
        <h1 style={{ margin: 0 }}>Events</h1>
        <Link className="btn" to="/admin/events/new">+ Add event</Link>
      </div>
      <div className="toolbar">
        <input className="grow" type="search" placeholder="Search events..." aria-label="Search events" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      </div>
      {message.text && <div className={`alert alert-${message.type === "error" ? "error" : "success"}`} role="status">{message.text}</div>}

      {loading && <Spinner label="Loading events..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={reload} />}
      {!loading && !error && data.data.length === 0 && <EmptyState title="No events found"><Link className="btn" to="/admin/events/new">Create your first event</Link></EmptyState>}
      {!loading && !error && data.data.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead><tr><th></th><th>Event</th><th>Date</th><th>Price</th><th>Sold / Total</th><th>Actions</th></tr></thead>
              <tbody>
                {data.data.map((e) => (
                  <tr key={e._id}>
                    <td><ImageWithFallback className="thumb-sm" src={e.image} alt="" /></td>
                    <td><b>{e.title}</b><br /><span className="muted">{e.category} · {e.city}</span></td>
                    <td>{formatDateTime(e.date)} {isPast(e.date) && <span className="badge badge-muted">Ended</span>}</td>
                    <td>{formatPrice(e.price)}</td>
                    <td>{e.soldTickets} / {e.totalTickets}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="btn btn-sm btn-outline" to={`/admin/events/${e._id}/edit`}>Edit</Link>
                        <button className="btn btn-sm btn-danger" onClick={() => handleDelete(e)}>Delete</button>
                      </div>
                    </td>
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

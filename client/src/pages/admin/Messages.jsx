import { useState } from "react";
import EmptyState from "../../components/EmptyState.jsx";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import Pagination from "../../components/Pagination.jsx";
import Spinner from "../../components/Spinner.jsx";
import { getMessages, markMessageRead } from "../../api/adminService.js";
import { getErrorMessage } from "../../api/http.js";
import { useFetch } from "../../hooks/index.js";
import { formatDateTime } from "../../utils/format.js";

export default function Messages() {
  const [page, setPage] = useState(1);
  const [actionError, setActionError] = useState("");
  const { data, loading, error, reload } = useFetch(() => getMessages({ page, limit: 10 }), [page]);

  const markRead = async (id) => {
    setActionError("");
    try { await markMessageRead(id); reload(); } catch (err) { setActionError(getErrorMessage(err)); }
  };

  return (
    <>
      <h1>Contact messages</h1>
      {actionError && <div className="alert alert-error" role="alert">{actionError}</div>}
      {loading && <Spinner label="Loading messages..." />}
      {!loading && error && <ErrorMessage error={error} onRetry={reload} />}
      {!loading && !error && data.data.length === 0 && <EmptyState icon="✉️" title="No messages yet" />}
      {!loading && !error && data.data.length > 0 && (
        <>
          <div className="stack">
            {data.data.map((m) => (
              <article className="panel" key={m._id}>
                <div className="toolbar" style={{ marginBottom: 6 }}>
                  <h3 style={{ margin: 0 }}>{m.subject} {m.status === "new" && <span className="badge badge-warn">New</span>}</h3>
                  <span className="muted">{formatDateTime(m.createdAt)}</span>
                </div>
                <p className="muted" style={{ marginBottom: 8 }}>{m.name} · <a href={`mailto:${m.email}`}>{m.email}</a></p>
                {/* React escapes this text automatically, so a malicious message cannot run scripts */}
                <p style={{ whiteSpace: "pre-wrap" }}>{m.message}</p>
                {m.status === "new" && <button className="btn btn-sm btn-outline" onClick={() => markRead(m._id)}>Mark as read</button>}
              </article>
            ))}
          </div>
          <Pagination pagination={data.pagination} onChange={setPage} />
        </>
      )}
    </>
  );
}

// pagination = { page, pages, total } as returned by the API
export default function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages } = pagination;

  // show: 1 ... (page-1) page (page+1) ... last
  const numbers = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Prev</button>
      {numbers.map((n, i) => (
        <span key={n} style={{ display: "contents" }}>
          {i > 0 && n - numbers[i - 1] > 1 && <span aria-hidden="true">…</span>}
          <button className={`btn btn-sm page ${n === page ? "" : "btn-outline"}`} aria-current={n === page ? "page" : undefined} onClick={() => onChange(n)}>
            {n}
          </button>
        </span>
      ))}
      <button className="btn btn-outline btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next →</button>
    </nav>
  );
}

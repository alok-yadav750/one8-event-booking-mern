const TONES = { confirmed: "ok", completed: "muted", cancelled: "danger", unpaid: "warn", paid: "ok" };
const LABELS = { confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", unpaid: "Unpaid", paid: "Paid" };

export default function StatusBadge({ value }) {
  return <span className={`badge badge-${TONES[value] || "muted"}`}>{LABELS[value] || value}</span>;
}

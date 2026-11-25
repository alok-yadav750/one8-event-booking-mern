export default function Spinner({ label = "Loading..." }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <div className="spinner" />
      <p className="muted" style={{ margin: 0 }}>{label}</p>
    </div>
  );
}

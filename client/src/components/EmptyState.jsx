export default function EmptyState({ icon = "🎟️", title, children }) {
  return (
    <div className="state-box">
      <div className="icon" aria-hidden="true">{icon}</div>
      <h3>{title}</h3>
      {children && <div className="muted">{children}</div>}
    </div>
  );
}

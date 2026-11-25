import { useId } from "react";

// A label + input + error message, wired together for screen readers.
// `as` lets you render a <textarea> or <select> instead of <input>.
export default function FormField({ label, error, hint, as: Tag = "input", children, className = "", ...props }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-invalid={error ? "true" : "false"} aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined} {...props}>
        {children}
      </Tag>
      {hint && !error && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  );
}

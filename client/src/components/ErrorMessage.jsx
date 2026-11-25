import { getErrorMessage } from "../api/http.js";

// `error` can be an axios error object or a plain string
export default function ErrorMessage({ error, onRetry }) {
  if (!error) return null;
  const message = typeof error === "string" ? error : getErrorMessage(error);
  return (
    <div className="alert alert-error" role="alert">
      <strong>Something went wrong.</strong> {message}
      {onRetry && (
        <div style={{ marginTop: 8 }}>
          <button className="btn btn-sm btn-outline" onClick={onRetry}>Try again</button>
        </div>
      )}
    </div>
  );
}

import { Link } from "react-router-dom";
import EmptyState from "../components/EmptyState.jsx";
import { useDocumentTitle } from "../hooks/index.js";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <div className="container section">
      <EmptyState icon="🧭" title="Page not found">
        <p>The page you are looking for does not exist or has moved.</p>
        <Link className="btn" to="/">Back to home</Link>
      </EmptyState>
    </div>
  );
}

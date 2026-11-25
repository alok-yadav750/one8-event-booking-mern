import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import Spinner from "./Spinner.jsx";

// Wrap routes that need login. adminOnly also needs the "admin" role.
// NOTE: this only controls what the user SEES. The real security is the server's protect/authorize middleware.
export default function ProtectedRoute({ adminOnly = false }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <div className="container section"><Spinner label="Checking your session..." /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (adminOnly && !isAdmin) {
    return (
      <div className="container section">
        <div className="alert alert-error" role="alert">You do not have permission to view this page (admin access required).</div>
      </div>
    );
  }
  return <Outlet />;
}

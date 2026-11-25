import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/FormField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage, getFieldErrors } from "../api/http.js";
import { useDocumentTitle } from "../hooks/index.js";
import { runValidators, validateEmail } from "../utils/validators.js";

export default function Login() {
  useDocumentTitle("Login");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/"; // where to go after login (set by ProtectedRoute / BookingForm)

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: "" }); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = runValidators(form, { email: validateEmail, password: (v) => (v ? "" : "Password is required") });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setServerError("");
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      navigate(from === "/" && user.role === "admin" ? "/admin" : from, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSaving(false);
    }
  };

  return (
    <div className="container section">
      <div className="panel narrow">
        <h1>Welcome back</h1>
        <p className="muted">Log in to book tickets and manage your bookings.</p>
        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
          <FormField label="Password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange} error={errors.password} />
          <button className="btn btn-block" type="submit" disabled={saving}>{saving ? "Logging in..." : "Login"}</button>
        </form>
        <p className="center" style={{ marginTop: 16, marginBottom: 0 }}>
          Don't have an account? <Link to="/register" state={location.state}>Sign up</Link>
        </p>
      </div>
    </div>
  );
}

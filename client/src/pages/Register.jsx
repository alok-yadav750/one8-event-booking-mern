import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import FormField from "../components/FormField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getErrorMessage, getFieldErrors } from "../api/http.js";
import { useDocumentTitle } from "../hooks/index.js";
import { runValidators, validateEmail, validateName, validatePassword } from "../utils/validators.js";

export default function Register() {
  useDocumentTitle("Create account");
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: "" }); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = runValidators(form, {
      name: validateName,
      email: validateEmail,
      password: validatePassword,
      confirm: (v, all) => (v !== all.password ? "Passwords do not match" : ""),
    });
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setServerError("");
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSaving(false);
    }
  };

  return (
    <div className="container section">
      <div className="panel narrow">
        <h1>Create your account</h1>
        <p className="muted">It takes less than a minute.</p>
        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Full name" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
          <FormField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
          <FormField label="Password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={handleChange} error={errors.password} hint="At least 8 characters, with a letter and a number." />
          <FormField label="Confirm password" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={handleChange} error={errors.confirm} />
          <button className="btn btn-block" type="submit" disabled={saving}>{saving ? "Creating account..." : "Sign up"}</button>
        </form>
        <p className="center" style={{ marginTop: 16, marginBottom: 0 }}>
          Already have an account? <Link to="/login" state={location.state}>Login</Link>
        </p>
      </div>
    </div>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import FormField from "../components/FormField.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { updateProfile } from "../api/authService.js";
import { getErrorMessage, getFieldErrors } from "../api/http.js";
import { useDocumentTitle } from "../hooks/index.js";
import { formatDate } from "../utils/format.js";
import { runValidators, validateName, validatePassword } from "../utils/validators.js";

export default function Profile() {
  useDocumentTitle("My Profile");
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const changingPassword = Boolean(pw.currentPassword || pw.newPassword);
    const found = {
      ...runValidators({ name }, { name: validateName }),
      ...(changingPassword
        ? runValidators(pw, { currentPassword: (v) => (v ? "" : "Enter your current password"), newPassword: validatePassword })
        : {}),
    };
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      const payload = { name: name.trim(), ...(changingPassword && pw) };
      setUser(await updateProfile(payload));
      setPw({ currentPassword: "", newPassword: "" });
      setMessage({ type: "success", text: changingPassword ? "Profile and password updated." : "Profile updated." });
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err) });
      setErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container section">
      <div className="panel wide-narrow">
        <h1>My Profile</h1>
        <p className="muted">
          {user.email} · <span className="badge">{user.role === "admin" ? "Administrator" : "Member"}</span> · joined {formatDate(user.createdAt)}
        </p>
        {message.text && <div className={`alert alert-${message.type === "error" ? "error" : "success"}`} role="status">{message.text}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <h2 style={{ fontSize: "1.15rem", marginTop: 24 }}>Change password (optional)</h2>
          <div className="form-grid two">
            <FormField label="Current password" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={errors.currentPassword} />
            <FormField label="New password" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={errors.newPassword} />
          </div>
          <div className="row-actions">
            <button className="btn" type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</button>
            <Link className="btn btn-outline" to="/bookings">My bookings</Link>
          </div>
        </form>
      </div>
    </div>
  );
}

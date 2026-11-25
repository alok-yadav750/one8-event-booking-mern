import { useState } from "react";
import FormField from "../components/FormField.jsx";
import { sendMessage } from "../api/contactService.js";
import { getErrorMessage, getFieldErrors } from "../api/http.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useDocumentTitle } from "../hooks/index.js";
import { runValidators, validateEmail, validateName } from "../utils/validators.js";

const rules = {
  name: validateName,
  email: validateEmail,
  subject: (v) => (v.trim().length < 3 ? "Subject must be at least 3 characters" : v.trim().length > 120 ? "Subject is too long" : ""),
  message: (v) => (v.trim().length < 10 ? "Message must be at least 10 characters" : v.trim().length > 2000 ? "Message is too long (max 2000 characters)" : ""),
};

export default function Contact() {
  useDocumentTitle("Contact");
  const { user } = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", subject: "", message: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: "" }); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = runValidators(form, rules);
    setErrors(found);
    if (Object.keys(found).length) return;
    setSaving(true);
    setStatus({ type: "", text: "" });
    try {
      const res = await sendMessage({ name: form.name.trim(), email: form.email.trim(), subject: form.subject.trim(), message: form.message.trim() });
      setStatus({ type: "success", text: res.message });
      setForm({ ...form, subject: "", message: "" });
    } catch (err) {
      setStatus({ type: "error", text: getErrorMessage(err) });
      setErrors(getFieldErrors(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container section">
      <div className="wide-narrow">
        <h1>Contact us</h1>
        <p className="muted">Questions about an event or a booking? Send us a message and we will reply by email.</p>
        <div className="panel">
          {status.text && <div className={`alert alert-${status.type === "error" ? "error" : "success"}`} role="status">{status.text}</div>}
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid two">
              <FormField label="Your name" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
              <FormField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} error={errors.email} />
              <FormField className="span-2" label="Subject" name="subject" value={form.subject} onChange={handleChange} error={errors.subject} maxLength={120} />
              <FormField className="span-2" label="Message" name="message" as="textarea" value={form.message} onChange={handleChange} error={errors.message} maxLength={2000} hint={`${form.message.length}/2000`} />
            </div>
            <button className="btn" type="submit" disabled={saving}>{saving ? "Sending..." : "Send message"}</button>
          </form>
        </div>
      </div>
    </div>
  );
}

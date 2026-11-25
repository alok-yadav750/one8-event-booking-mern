import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ErrorMessage from "../../components/ErrorMessage.jsx";
import FormField from "../../components/FormField.jsx";
import Spinner from "../../components/Spinner.jsx";
import { createEvent, getEvent, updateEvent } from "../../api/eventService.js";
import { getErrorMessage, getFieldErrors } from "../../api/http.js";
import { toLocalInput } from "../../utils/format.js";

const EMPTY = {
  title: "", description: "", category: "Music", city: "Delhi", venue: "", date: "", price: "0", totalTickets: "100", image: "",
  heading: "", detailImage: "", details: "", linkText: "", linkUrl: "",
};
const isUrl = (v) => /^https?:\/\/\S+$/i.test(v);

// ONE form used for both "Add event" (/admin/events/new) and "Edit event" (/admin/events/:id/edit)
export default function EventForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY);
  const [sold, setSold] = useState(0);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState(null);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!editing) return;
    getEvent(id)
      .then((e) => {
        setSold(e.soldTickets || 0);
        setForm({
          ...EMPTY, title: e.title, description: e.description, category: e.category, city: e.city || "", venue: e.venue || "",
          date: toLocalInput(e.date), price: String(e.price ?? 0), totalTickets: String(e.totalTickets ?? 0), image: e.image,
          heading: e.heading || "", detailImage: e.detailImage || "", details: e.details || "", linkText: e.link?.text || "", linkUrl: e.link?.url || "",
        });
      })
      .catch(setLoadError)
      .finally(() => setLoading(false));
  }, [id, editing]);

  const handleChange = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: "" }); };

  const validate = () => {
    const e = {};
    if (form.title.trim().length < 3) e.title = "Title must be at least 3 characters";
    if (form.description.trim().length < 10) e.description = "Description must be at least 10 characters";
    if (form.venue.trim().length < 2) e.venue = "Venue is required";
    if (!form.date) e.date = "Date and time are required";
    if (form.price === "" || Number(form.price) < 0) e.price = "Price must be 0 or more";
    if (!Number.isInteger(Number(form.totalTickets)) || Number(form.totalTickets) < Math.max(1, sold)) e.totalTickets = `Must be a whole number of at least ${Math.max(1, sold)}${sold ? " (tickets already sold)" : ""}`;
    if (!isUrl(form.image)) e.image = "Enter a valid image URL starting with http:// or https://";
    if (form.detailImage && !isUrl(form.detailImage)) e.detailImage = "Must be a valid http(s) URL";
    if (form.linkUrl && !isUrl(form.linkUrl)) e.linkUrl = "Must be a valid http(s) URL";
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload = {
      title: form.title.trim(), description: form.description.trim(), category: form.category, city: form.city.trim() || undefined, venue: form.venue.trim(),
      date: new Date(form.date).toISOString(), price: Number(form.price), totalTickets: Number(form.totalTickets), image: form.image.trim(),
      heading: form.heading.trim(), detailImage: form.detailImage.trim(), details: form.details.trim(),
      link: { text: form.linkText.trim(), url: form.linkUrl.trim() },
    };
    setSaving(true);
    setServerError("");
    try {
      if (editing) await updateEvent(id, payload); else await createEvent(payload);
      navigate("/admin/events");
    } catch (err) {
      setServerError(getErrorMessage(err));
      setErrors(getFieldErrors(err));
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading event..." />;
  if (loadError) return <><ErrorMessage error={loadError} /><Link className="btn btn-outline" to="/admin/events">← Back</Link></>;

  return (
    <>
      <h1>{editing ? "Edit event" : "Add new event"}</h1>
      <form className="panel" onSubmit={handleSubmit} noValidate>
        {serverError && <div className="alert alert-error" role="alert">{serverError}</div>}
        <div className="form-grid two">
          <FormField className="span-2" label="Title" name="title" value={form.title} onChange={handleChange} error={errors.title} maxLength={150} />
          <FormField className="span-2" label="Short description (shown on the card)" name="description" as="textarea" value={form.description} onChange={handleChange} error={errors.description} maxLength={1000} style={{ minHeight: 90 }} />
          <FormField label="Category" name="category" as="select" value={form.category} onChange={handleChange} error={errors.category}>
            <option>Music</option><option>Sports</option><option>Shopping</option>
          </FormField>
          <FormField label="City" name="city" value={form.city} onChange={handleChange} error={errors.city} />
          <FormField label="Venue" name="venue" value={form.venue} onChange={handleChange} error={errors.venue} />
          <FormField label="Date & time" name="date" type="datetime-local" value={form.date} onChange={handleChange} error={errors.date} />
          <FormField label="Ticket price (₹, 0 = free)" name="price" type="number" min="0" step="0.01" value={form.price} onChange={handleChange} error={errors.price} />
          <FormField label="Total tickets" name="totalTickets" type="number" min={Math.max(1, sold)} step="1" value={form.totalTickets} onChange={handleChange} error={errors.totalTickets} hint={editing ? `${sold} already sold` : undefined} />
          <FormField className="span-2" label="Card image URL" name="image" type="url" value={form.image} onChange={handleChange} error={errors.image} placeholder="https://..." />
        </div>

        <h2 style={{ fontSize: "1.1rem", marginTop: 12 }}>Details page (optional)</h2>
        <div className="form-grid two">
          <FormField label="Heading" name="heading" value={form.heading} onChange={handleChange} />
          <FormField label="Details image URL" name="detailImage" type="url" value={form.detailImage} onChange={handleChange} error={errors.detailImage} />
          <FormField className="span-2" label="Details text" name="details" as="textarea" value={form.details} onChange={handleChange} hint="Use **double asterisks** for bold. New lines are kept." />
          <FormField label="Link text" name="linkText" value={form.linkText} onChange={handleChange} />
          <FormField label="Link URL" name="linkUrl" type="url" value={form.linkUrl} onChange={handleChange} error={errors.linkUrl} />
        </div>

        <div className="row-actions">
          <button className="btn" type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create event"}</button>
          <Link className="btn btn-outline" to="/admin/events">Cancel</Link>
        </div>
      </form>
    </>
  );
}

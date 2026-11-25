import { Link, useParams } from "react-router-dom";
import { getEvent } from "../api/eventService.js";
import BookingForm from "../components/BookingForm.jsx";
import DetailText from "../components/DetailText.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import ImageWithFallback from "../components/ImageWithFallback.jsx";
import Spinner from "../components/Spinner.jsx";
import { useDocumentTitle, useFetch } from "../hooks/index.js";
import { CATEGORY_ICONS, availability, formatDate, formatPrice, formatTime } from "../utils/format.js";

export default function EventDetails() {
  const { id } = useParams();
  const { data: event, loading, error, reload } = useFetch(() => getEvent(id), [id]);
  useDocumentTitle(event?.title || "Event details");

  // Only show the full-page spinner on the FIRST load. Later reloads (refreshing availability) keep the page and the form state.
  if (loading && !event) return <div className="container section"><Spinner label="Loading event..." /></div>;
  if (error && !event) {
    return (
      <div className="container section">
        <ErrorMessage error={error} onRetry={reload} />
        <Link to="/" className="btn btn-outline">← Back to events</Link>
      </div>
    );
  }

  const avail = availability(event);

  return (
    <div className="container">
      <p className="breadcrumb"><Link to="/">Home</Link> / <Link to={`/?category=${event.category}#events`}>{event.category}</Link> / {event.title}</p>

      <div className="details-grid">
        <div>
          <ImageWithFallback className="details-image" src={event.detailImage || event.image} alt={event.title} loading="eager" />

          <div className="detail-text">
            {event.heading && <h2>{event.heading}</h2>}
            <h3><DetailText text={event.details || event.description} /></h3>

            {event.link?.url && (
              <details style={{ marginTop: 16 }}>
                <summary>{event.link.summary || "Click below for details"}</summary>
                <a href={event.link.url} target="_blank" rel="noreferrer noopener">{event.link.text || event.link.url}</a>
              </details>
            )}
          </div>
        </div>

        <aside className="panel sticky" id="book" aria-label="Event information and booking" style={{ scrollMarginTop: 90 }}>
          <span className="badge">{CATEGORY_ICONS[event.category]} {event.category}</span>
          <h1 style={{ fontSize: "1.5rem", marginTop: 8 }}>{event.title}</h1>
          <p className="muted">{event.description}</p>

          <ul className="facts">
            <li><span className="k">Date</span><span className="v">{formatDate(event.date)}</span></li>
            <li><span className="k">Time</span><span className="v">{event.date ? formatTime(event.date) : "TBA"}</span></li>
            <li><span className="k">Venue</span><span className="v">{event.venue || "To be announced"}</span></li>
            <li><span className="k">City</span><span className="v">{event.city}</span></li>
            <li><span className="k">Price / ticket</span><span className="v">{formatPrice(event.price)}</span></li>
            <li><span className="k">Availability</span><span className="v"><span className={`badge badge-${avail.tone}`}>{avail.label}</span></span></li>
          </ul>

          <h2 style={{ fontSize: "1.2rem" }}>Book tickets</h2>
          <BookingForm event={event} onBooked={reload} />
        </aside>
      </div>
    </div>
  );
}

import { Link } from "react-router-dom";
import ImageWithFallback from "./ImageWithFallback.jsx";
import { CATEGORY_ICONS, availability, formatDate, formatTime, formatPrice } from "../utils/format.js";

export default function EventCard({ event }) {
  const avail = availability(event);
  return (
    <article className="event-card">
      <div className="thumb">
        <ImageWithFallback src={event.image} alt={`${event.title} poster`} />
        <span className="badge badge-cat cat-badge">{CATEGORY_ICONS[event.category]} {event.category}</span>
      </div>
      <div className="body">
        <h3><Link to={`/events/${event._id}`}>{event.title}</Link></h3>
        <p className="desc">{event.description}</p>
        <div className="event-meta">
          <span>📅 {formatDate(event.date)}{event.date && ` · ${formatTime(event.date)}`}</span>
          <span>📍 {[event.venue, event.city].filter(Boolean).join(", ")}</span>
        </div>
        <div className="foot">
          <div>
            <div className="price">{formatPrice(event.price)}</div>
            <span className={`badge badge-${avail.tone}`}>{avail.label}</span>
          </div>
          {/* Goes to the details page where the booking form lives */}
          <Link className="btn btn-sm" to={`/events/${event._id}#book`} aria-disabled={!avail.bookable}>
            {avail.bookable ? "Book Now" : "View"}
          </Link>
        </div>
      </div>
    </article>
  );
}

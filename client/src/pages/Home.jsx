import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Hero from "../components/Hero.jsx";
import EventFilters from "../components/EventFilters.jsx";
import EventCard from "../components/EventCard.jsx";
import Pagination from "../components/Pagination.jsx";
import Spinner from "../components/Spinner.jsx";
import ErrorMessage from "../components/ErrorMessage.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { listEvents } from "../api/eventService.js";
import { getMyBookings } from "../api/bookingService.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useDocumentTitle, useFetch } from "../hooks/index.js";

const PAGE_SIZE = 9;

export default function Home() {
  useDocumentTitle("Book Your Favourite Events");
  const { user } = useAuth();
  const eventsRef = useRef(null);

  // The URL is the single source of truth for filters: /?q=jazz&category=Music&sort=price&page=2
  // => back button works, and filtered pages can be shared/bookmarked.
  const [params, setParams] = useSearchParams();
  const search = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "date";
  const page = Number(params.get("page")) || 1;

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: "", ...changes }).forEach(([k, v]) => (v && !(k === "page" && v === 1) && !(k === "sort" && v === "date") ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  // Load events from MongoDB (through the API) whenever a filter changes
  const { data, loading, error, reload } = useFetch(
    () => listEvents({ search, category, sort, page, limit: PAGE_SIZE }),
    [search, category, sort, page]
  );

  // How many active bookings the logged-in user has (kept from the original "Bookings: N" counter)
  const { data: myBookings } = useFetch(() => (user ? getMyBookings({ status: "confirmed", limit: 1 }) : Promise.resolve(null)), [user?._id]);

  const explore = () => eventsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // arriving via a link like /?category=Music#events: scroll to the events section once
  useEffect(() => {
    if (window.location.hash === "#events") setTimeout(explore, 100);
  }, []);

  const events = data?.data || [];
  const pagination = data?.pagination;
  const hasFilters = Boolean(search || category);

  return (
    <>
      <Hero onExplore={explore} />

      <section id="events" ref={eventsRef} className="section container" aria-labelledby="events-title" style={{ scrollMarginTop: 80 }}>
        <div className="section-head">
          <h2 id="events-title">Upcoming Events</h2>
          <span className="muted">
            {pagination && !loading && `${pagination.total} event${pagination.total === 1 ? "" : "s"} found`}
            {user && myBookings && <> · <Link to="/bookings">Bookings: {myBookings.pagination.total}</Link></>}
          </span>
        </div>

        <EventFilters
          search={search}
          category={category}
          sort={sort}
          onSearch={(q) => update({ q })}
          onCategory={(c) => update({ category: c })}
          onSort={(s) => update({ sort: s })}
        />

        {loading && <Spinner label="Loading events..." />}
        {!loading && error && <ErrorMessage error={error} onRetry={reload} />}

        {!loading && !error && events.length === 0 && (
          <EmptyState icon="🔎" title={hasFilters ? "No events match your search" : "No upcoming events right now"}>
            {hasFilters ? (
              <button className="btn btn-outline" onClick={() => setParams({}, { replace: true })}>Clear filters</button>
            ) : (
              <p>Please check back soon - new events are added regularly.</p>
            )}
          </EmptyState>
        )}

        {!loading && !error && events.length > 0 && (
          <>
            <div className="card-grid">{events.map((e) => <EventCard key={e._id} event={e} />)}</div>
            <Pagination pagination={pagination} onChange={(p) => { update({ page: p }); eventsRef.current?.scrollIntoView({ behavior: "smooth" }); }} />
          </>
        )}
      </section>
    </>
  );
}

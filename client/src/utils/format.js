const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

export const formatPrice = (n) => (!n ? "Free" : inr.format(n));
export const formatMoney = (n) => inr.format(n || 0); // always shows the number, even 0

export const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "Date to be announced");
export const formatTime = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : "");
export const formatDateTime = (d) => (d ? `${formatDate(d)}, ${formatTime(d)}` : "-");

export const isPast = (d) => Boolean(d) && new Date(d) <= new Date();

// <input type="datetime-local"> needs "YYYY-MM-DDTHH:mm" in LOCAL time
export const toLocalInput = (d) => {
  if (!d) return "";
  const date = new Date(d);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

// Availability text for cards/details
export const availability = (event) => {
  if (isPast(event.date)) return { label: "Ended", tone: "muted", bookable: false };
  if (event.availableTickets <= 0) return { label: "Sold out", tone: "danger", bookable: false };
  if (event.availableTickets <= 10) return { label: `Only ${event.availableTickets} left`, tone: "warn", bookable: true };
  return { label: `${event.availableTickets} tickets left`, tone: "ok", bookable: true };
};

export const CATEGORY_ICONS = { Music: "🎵", Sports: "🏏", Shopping: "🛍" };

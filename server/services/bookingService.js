const Event = require("../models/Event");
const Booking = require("../models/Booking");
const ApiError = require("../utils/ApiError");

/**
 * RESERVE tickets atomically.
 * One single MongoDB operation says: "if this event still has >= n tickets (and has not started),
 * subtract n". MongoDB executes the filter + update as one indivisible step, so if two people
 * book the last ticket at the same moment only ONE of them succeeds. No race condition, no negative stock.
 * Returns the updated event, or null when there were not enough tickets.
 */
exports.reserveTickets = (eventId, count, { requireFuture = true } = {}) => {
  const filter = { _id: eventId, availableTickets: { $gte: count } };
  if (requireFuture) filter.date = { $gt: new Date() };
  return Event.findOneAndUpdate(filter, { $inc: { availableTickets: -count } }, { new: true });
};

/**
 * RELEASE tickets (cancellation / compensation). The aggregation-pipeline update caps the result at
 * totalTickets, so availability can never exceed the real capacity even if called twice by mistake.
 */
exports.releaseTickets = (eventId, count) =>
  Event.updateOne({ _id: eventId }, [
    { $set: { availableTickets: { $min: ["$totalTickets", { $add: ["$availableTickets", count] }] } } },
  ]);

/** Tickets a user already holds (active bookings) for one event. Used for the 10-per-user limit. */
exports.activeTicketsForUser = async (userId, eventId) => {
  const [row] = await Booking.aggregate([
    { $match: { user: userId, event: eventId, status: { $in: Booking.ACTIVE_STATUSES } } },
    { $group: { _id: null, tickets: { $sum: "$tickets" } } },
  ]);
  return row ? row.tickets : 0;
};

/**
 * Move a booking to a new status and keep ticket stock consistent.
 *   active -> cancelled : release the tickets
 *   cancelled -> active : reserve the tickets again (fails with 409 if sold out)
 *   active <-> active   : just change the status
 * Every transition is guarded by `status: <old status>` in the filter, so two clicks / two requests
 * can never release (or reserve) the same tickets twice.
 */
exports.changeBookingStatus = async (booking, newStatus, { requireFutureForReserve = false } = {}) => {
  const from = booking.status;
  if (from === newStatus) return booking;

  const wasActive = Booking.ACTIVE_STATUSES.includes(from);
  const willBeActive = Booking.ACTIVE_STATUSES.includes(newStatus);
  const set = { status: newStatus };
  if (newStatus === "cancelled") set.cancelledAt = new Date();
  const unset = willBeActive ? { cancelledAt: "" } : {};
  const update = { $set: set, ...(Object.keys(unset).length && { $unset: unset }) };

  let reserved = false;
  if (!wasActive && willBeActive) {
    const ok = await exports.reserveTickets(booking.event, booking.tickets, { requireFuture: requireFutureForReserve });
    if (!ok) throw new ApiError(409, "Not enough tickets are available to re-activate this booking.");
    reserved = true;
  }

  const updated = await Booking.findOneAndUpdate({ _id: booking._id, status: from }, update, { new: true });
  if (!updated) {
    if (reserved) await exports.releaseTickets(booking.event, booking.tickets); // undo our reservation
    throw new ApiError(409, "This booking was changed by someone else. Please refresh and try again.");
  }
  if (wasActive && !willBeActive) await exports.releaseTickets(booking.event, booking.tickets);
  return updated;
};

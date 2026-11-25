const Booking = require("../models/Booking");
const Event = require("../models/Event");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");
const generateReference = require("../utils/generateReference");
const { reserveTickets, releaseTickets, activeTicketsForUser, changeBookingStatus } = require("../services/bookingService");
const { escapeRegex } = require("../utils/sanitize");

const MAX_TICKETS_PER_USER_PER_EVENT = 10;
const EVENT_FIELDS = "title city venue date category image price";
const round2 = (n) => Math.round(n * 100) / 100;

// POST /api/bookings  (logged-in user)   body: { eventId, name, email, tickets }
exports.createBooking = asyncHandler(async (req, res) => {
  const { eventId, name, email, tickets } = req.body;

  const event = await Event.findById(eventId);
  if (!event) throw new ApiError(404, "Event not found");
  if (!event.date || event.date <= new Date()) throw new ApiError(400, "This event has already started or ended. Booking is closed.");

  // Invalid/duplicate protection: one user cannot hold more than 10 tickets for the same event
  const alreadyHeld = await activeTicketsForUser(req.user._id, event._id);
  if (alreadyHeld + tickets > MAX_TICKETS_PER_USER_PER_EVENT) {
    throw new ApiError(400, `You can hold at most ${MAX_TICKETS_PER_USER_PER_EVENT} tickets for one event (you already have ${alreadyHeld}).`);
  }

  // STEP 1: atomically take the tickets. If someone else got the last ones first, this returns null.
  const reservedEvent = await reserveTickets(event._id, tickets);
  if (!reservedEvent) {
    const fresh = await Event.findById(event._id).select("availableTickets");
    const left = fresh ? fresh.availableTickets : 0;
    throw new ApiError(409, left === 0 ? "Sorry, this event is sold out." : `Only ${left} ticket(s) are available.`);
  }

  // STEP 2: save the booking. If saving fails, give the tickets back (compensation).
  try {
    let booking;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        booking = await Booking.create({
          reference: generateReference(),
          user: req.user._id,
          event: event._id,
          name,
          email,
          tickets,
          unitPrice: event.price,
          totalAmount: round2(event.price * tickets),
        });
        break;
      } catch (err) {
        const isRefCollision = err.code === 11000 && err.keyPattern && err.keyPattern.reference;
        if (!isRefCollision || attempt === 4) throw err; // extremely unlikely: retry with a new reference
      }
    }
    await booking.populate("event", EVENT_FIELDS);
    return res.status(201).json(booking);
  } catch (err) {
    await releaseTickets(event._id, tickets);
    throw err;
  }
});

// GET /api/bookings/my?status=&page=&limit=  (logged-in user: ONLY their own bookings)
exports.getMyBookings = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 10;
  const filter = { user: req.user._id }; // <- this line is what makes bookings private
  if (req.query.status) filter.status = req.query.status;
  const [data, total] = await Promise.all([
    Booking.find(filter).populate("event", EVENT_FIELDS).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// GET /api/bookings/:id  (owner or admin)
exports.getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("event", EVENT_FIELDS);
  // 404 (not 403) for other people's bookings, so ids cannot be probed
  if (!booking || (req.user.role !== "admin" && String(booking.user) !== String(req.user._id))) throw new ApiError(404, "Booking not found");
  res.json(booking);
});

// PATCH /api/bookings/:id/cancel  (owner or admin)
exports.cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  const isAdmin = req.user.role === "admin";
  // 404 (not 403) for other people's bookings, so ids cannot be probed
  if (!booking || (!isAdmin && String(booking.user) !== String(req.user._id))) throw new ApiError(404, "Booking not found");
  if (booking.status !== "confirmed") throw new ApiError(409, `A ${booking.status} booking cannot be cancelled.`);

  if (!isAdmin) {
    const event = await Event.findById(booking.event).select("date");
    if (event && event.date && event.date <= new Date()) {
      throw new ApiError(400, "This event has already started, so the booking can no longer be cancelled.");
    }
  }
  // Atomic status change + ticket release (see services/bookingService.js)
  const updated = await changeBookingStatus(booking, "cancelled");
  await updated.populate("event", EVENT_FIELDS);
  res.json(updated);
});

// ---------------- ADMIN ----------------

// GET /api/admin/bookings?status=&search=&page=&limit=
exports.adminListBookings = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 10;
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search && req.query.search.trim()) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    filter.$or = [{ reference: rx }, { email: rx }, { name: rx }];
  }
  const [data, total] = await Promise.all([
    Booking.find(filter).populate("event", EVENT_FIELDS).populate("user", "name email").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// PATCH /api/admin/bookings/:id/status   body: { status?, paymentStatus? }
exports.adminUpdateBooking = asyncHandler(async (req, res) => {
  let booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  const { status, paymentStatus } = req.body;

  if (status) booking = await changeBookingStatus(booking, status);
  if (paymentStatus) {
    if (paymentStatus === "paid" && booking.status === "cancelled") throw new ApiError(400, "A cancelled booking cannot be marked as paid.");
    booking = await Booking.findByIdAndUpdate(booking._id, { paymentStatus }, { new: true });
  }
  await booking.populate([{ path: "event", select: EVENT_FIELDS }, { path: "user", select: "name email" }]);
  res.json(booking);
});

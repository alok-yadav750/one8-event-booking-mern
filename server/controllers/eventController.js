const Event = require("../models/Event");
const Booking = require("../models/Booking");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");
const { escapeRegex } = require("../utils/sanitize");

const SORTS = {
  date: { date: 1, _id: 1 },
  "-date": { date: -1, _id: 1 },
  price: { price: 1, _id: 1 },
  "-price": { price: -1, _id: 1 },
  newest: { createdAt: -1, _id: 1 },
};

// Fields an admin may set. Anything else in the request body (e.g. availableTickets) is ignored.
const EDITABLE = ["title", "description", "category", "city", "venue", "date", "price", "image", "heading", "detailImage", "imageWidth", "imageHeight", "details", "link"];
const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));

// GET /api/events?search=&category=&sort=&page=&limit=&upcoming=
exports.getEvents = asyncHandler(async (req, res) => {
  const { search, category, sort = "date", upcoming = "true" } = req.query;
  const page = req.query.page || 1;
  const limit = req.query.limit || 9;
  const filter = {};

  if (category) filter.category = category;
  if (search && String(search).trim()) filter.title = { $regex: escapeRegex(String(search).trim()), $options: "i" }; // case-insensitive "contains"
  // By default only upcoming events are shown (events with no date, from the old version, are kept visible)
  if (upcoming === "true") filter.$or = [{ date: { $gte: new Date() } }, { date: { $exists: false } }, { date: null }];

  const [events, total] = await Promise.all([
    Event.find(filter)
      .select("-details -heading -detailImage -imageWidth -imageHeight -link")
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  res.json({ data: events, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// GET /api/events/:id
exports.getEventById = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, "Event not found");
  res.json(event);
});

// POST /api/events  (admin)
exports.createEvent = asyncHandler(async (req, res) => {
  // A new event starts with every ticket available
  const event = await Event.create({ ...pick(req.body, EDITABLE), totalTickets: req.body.totalTickets, availableTickets: req.body.totalTickets });
  res.status(201).json(event);
});

// PUT /api/events/:id  (admin)
exports.updateEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, "Event not found");

  // Changing capacity: new total may not be lower than tickets already sold.
  // The guard lives inside the DB filter, so a booking happening at the same moment cannot break it.
  if (req.body.totalTickets !== undefined && req.body.totalTickets !== event.totalTickets) {
    const newTotal = req.body.totalTickets;
    const changed = await Event.findOneAndUpdate(
      { _id: event._id, $expr: { $lte: [{ $subtract: ["$totalTickets", "$availableTickets"] }, newTotal] } },
      [{ $set: { availableTickets: { $subtract: [newTotal, { $subtract: ["$totalTickets", "$availableTickets"] }] }, totalTickets: newTotal } }],
      { new: true }
    );
    if (!changed) throw new ApiError(409, `Total tickets cannot be lower than the ${event.soldTickets} tickets already booked`);
  }

  const updated = await Event.findByIdAndUpdate(req.params.id, { $set: pick(req.body, EDITABLE) }, { new: true, runValidators: true });
  res.json(updated);
});

// DELETE /api/events/:id  (admin)
exports.deleteEvent = asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new ApiError(404, "Event not found");
  const activeBookings = await Booking.countDocuments({ event: event._id, status: { $in: Booking.ACTIVE_STATUSES } });
  if (activeBookings > 0) {
    throw new ApiError(409, `This event has ${activeBookings} active booking(s). Cancel them first, then delete the event.`);
  }
  await event.deleteOne();
  res.json({ message: "Event deleted", id: req.params.id });
});

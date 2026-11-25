const Event = require("../models/Event");
const User = require("../models/User");
const Booking = require("../models/Booking");
const ContactMessage = require("../models/ContactMessage");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");

// GET /api/admin/stats  -> every number comes from real bookings/events in MongoDB
exports.getStats = asyncHandler(async (req, res) => {
  const active = { status: { $in: Booking.ACTIVE_STATUSES } };

  const [totalEvents, totalBookings, totalUsers, unreadMessages, totals, byStatus, byCategory, topEvents, recent] = await Promise.all([
    Event.countDocuments(),
    Booking.countDocuments(),
    User.countDocuments(),
    ContactMessage.countDocuments({ status: "new" }),
    Booking.aggregate([
      { $match: active },
      {
        $group: {
          _id: null,
          ticketsSold: { $sum: "$tickets" },
          bookedValue: { $sum: "$totalAmount" },
          paidValue: { $sum: { $cond: [{ $eq: ["$paymentStatus", "paid"] }, "$totalAmount", 0] } },
        },
      },
    ]),
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: active },
      { $lookup: { from: "events", localField: "event", foreignField: "_id", as: "ev" } },
      { $unwind: "$ev" },
      { $group: { _id: "$ev.category", tickets: { $sum: "$tickets" }, bookedValue: { $sum: "$totalAmount" } } },
      { $sort: { bookedValue: -1 } },
    ]),
    Booking.aggregate([
      { $match: active },
      { $group: { _id: "$event", tickets: { $sum: "$tickets" }, bookedValue: { $sum: "$totalAmount" } } },
      { $sort: { tickets: -1 } },
      { $limit: 5 },
      { $lookup: { from: "events", localField: "_id", foreignField: "_id", as: "ev" } },
      { $unwind: "$ev" },
      { $project: { _id: 1, title: "$ev.title", tickets: 1, bookedValue: 1 } },
    ]),
    Booking.find().populate("event", "title").populate("user", "name").sort({ createdAt: -1 }).limit(5),
  ]);

  const t = totals[0] || { ticketsSold: 0, bookedValue: 0, paidValue: 0 };
  res.json({
    totalEvents,
    totalBookings,
    totalUsers,
    unreadMessages,
    ticketsSold: t.ticketsSold,
    // "Booked value" = price x tickets of confirmed/completed bookings. No online payments exist,
    // so only bookings an admin marked as paid count as collected.
    bookedValue: t.bookedValue,
    paidValue: t.paidValue,
    bookingsByStatus: Object.fromEntries(byStatus.map((s) => [s._id, s.count])),
    byCategory: byCategory.map((c) => ({ category: c._id, tickets: c.tickets, bookedValue: c.bookedValue })),
    topEvents,
    recentBookings: recent,
  });
});

// GET /api/admin/users
exports.listUsers = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const [data, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// GET /api/admin/messages
exports.listMessages = asyncHandler(async (req, res) => {
  const page = req.query.page || 1;
  const limit = req.query.limit || 20;
  const [data, total] = await Promise.all([
    ContactMessage.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    ContactMessage.countDocuments(),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

// PATCH /api/admin/messages/:id/read
exports.markMessageRead = asyncHandler(async (req, res) => {
  const msg = await ContactMessage.findByIdAndUpdate(req.params.id, { status: "read" }, { new: true });
  if (!msg) throw new ApiError(404, "Message not found");
  res.json(msg);
});

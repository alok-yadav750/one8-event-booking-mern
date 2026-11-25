const mongoose = require("mongoose");

const STATUSES = ["confirmed", "completed", "cancelled"];
const ACTIVE_STATUSES = ["confirmed", "completed"]; // statuses that hold tickets / count as sales

const bookingSchema = new mongoose.Schema(
  {
    reference: { type: String, required: true, unique: true, index: true }, // e.g. ONE8-7K2M9QXA
    // Relationships: a booking belongs to ONE user and ONE event
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },

    // Contact details typed in the booking form
    name: { type: String, required: [true, "Name is required"], trim: true, minlength: [2, "Name must be at least 2 characters"], maxlength: [80, "Name is too long"] },
    email: { type: String, required: [true, "Email is required"], trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"] },

    tickets: {
      type: Number,
      required: [true, "Number of tickets is required"],
      min: [1, "Minimum 1 ticket"],
      max: [10, "Maximum 10 tickets per booking"],
      validate: { validator: Number.isInteger, message: "Tickets must be a whole number" },
    },
    // Price is copied into the booking so later price changes never alter old bookings
    unitPrice: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },

    status: { type: String, enum: STATUSES, default: "confirmed" },
    // No payment gateway exists. Every booking starts as "unpaid" (booking confirmed, pay at venue / offline).
    paymentStatus: { type: String, enum: ["unpaid", "paid"], default: "unpaid" },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, createdAt: -1 }); // "my bookings" page
bookingSchema.index({ event: 1, status: 1 }); // availability / per-event checks
bookingSchema.index({ status: 1, createdAt: -1 }); // admin filters

const Booking = mongoose.model("Booking", bookingSchema);
Booking.STATUSES = STATUSES;
Booking.ACTIVE_STATUSES = ACTIVE_STATUSES;
module.exports = Booking;

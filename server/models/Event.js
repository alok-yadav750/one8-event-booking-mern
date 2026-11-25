const mongoose = require("mongoose");

const CATEGORIES = ["Music", "Sports", "Shopping"];

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Event title is required"], trim: true, maxlength: [150, "Title is too long"] },
    description: { type: String, required: [true, "Event description is required"], trim: true, maxlength: [1000, "Description is too long"] },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: { values: CATEGORIES, message: "Category must be Music, Sports or Shopping" },
    },
    city: { type: String, trim: true, default: "Delhi" },
    venue: { type: String, trim: true, maxlength: [150, "Venue is too long"] },
    // One field holds both date AND time (a JavaScript Date is a full timestamp)
    date: { type: Date },
    price: { type: Number, min: [0, "Price cannot be negative"], default: 0 },
    totalTickets: { type: Number, min: [0, "Total tickets cannot be negative"], default: 0, validate: { validator: Number.isInteger, message: "Total tickets must be a whole number" } },
    // Decreased on booking, increased on cancellation. The booking code guarantees it never goes below 0.
    availableTickets: { type: Number, min: [0, "Available tickets cannot be negative"], default: 0 },
    image: { type: String, required: [true, "Event image URL is required"] },

    // ---- Optional fields used by the event details page (kept from the original project) ----
    heading: { type: String },
    detailImage: { type: String },
    imageWidth: { type: Number, default: 400 },
    imageHeight: { type: Number, default: 400 },
    details: { type: String }, // **bold** and new lines are supported
    link: { summary: String, text: String, url: String },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

eventSchema.virtual("soldTickets").get(function () {
  return Math.max(0, (this.totalTickets || 0) - (this.availableTickets || 0));
});

// Indexes make the common queries fast (category filter + date sort, price sort, title lookup)
eventSchema.index({ category: 1, date: 1 });
eventSchema.index({ date: 1 });
eventSchema.index({ price: 1 });
eventSchema.index({ title: 1 });

const Event = mongoose.model("Event", eventSchema);
Event.CATEGORIES = CATEGORIES;
module.exports = Event;

const mongoose = require("mongoose");

const contactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, minlength: [2, "Name must be at least 2 characters"], maxlength: [80, "Name is too long"] },
    email: { type: String, required: [true, "Email is required"], trim: true, lowercase: true, match: [/^\S+@\S+\.\S+$/, "Please enter a valid email address"] },
    subject: { type: String, required: [true, "Subject is required"], trim: true, minlength: [3, "Subject must be at least 3 characters"], maxlength: [120, "Subject is too long"] },
    message: { type: String, required: [true, "Message is required"], trim: true, minlength: [10, "Message must be at least 10 characters"], maxlength: [2000, "Message is too long"] },
    status: { type: String, enum: ["new", "read"], default: "new" },
  },
  { timestamps: true }
);

contactMessageSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("ContactMessage", contactMessageSchema);

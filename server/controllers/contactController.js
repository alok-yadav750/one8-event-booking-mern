const ContactMessage = require("../models/ContactMessage");
const asyncHandler = require("../middleware/asyncHandler");

// POST /api/contact  (public)   body: { name, email, subject, message }
exports.createMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  await ContactMessage.create({ name, email, subject, message });
  res.status(201).json({ message: "Thank you! Your message has been received. We will get back to you soon." });
});

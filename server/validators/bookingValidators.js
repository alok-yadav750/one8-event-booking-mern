const { body, query } = require("express-validator");
const { stripTags } = require("../utils/sanitize");

exports.createBooking = [
  body("eventId").isMongoId().withMessage("A valid eventId is required"),
  body("name").isString().withMessage("Name is required").bail().customSanitizer(stripTags).isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters"),
  body("email").isString().withMessage("Email is required").bail().trim().isEmail().withMessage("Please enter a valid email address").bail().customSanitizer((v) => v.toLowerCase()),
  body("tickets").isInt({ min: 1, max: 10 }).withMessage("Tickets must be a whole number between 1 and 10").bail().toInt(),
];

exports.listBookings = [
  query("status").optional({ values: "falsy" }).isIn(["confirmed", "completed", "cancelled"]).withMessage("Invalid status"),
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
  query("search").optional().isString().isLength({ max: 100 }),
];

exports.updateStatus = [
  body("status").optional().isIn(["confirmed", "completed", "cancelled"]).withMessage("Status must be confirmed, completed or cancelled"),
  body("paymentStatus").optional().isIn(["unpaid", "paid"]).withMessage("paymentStatus must be unpaid or paid"),
  body().custom((value) => {
    if (!value.status && !value.paymentStatus) throw new Error("Provide status and/or paymentStatus");
    return true;
  }),
];

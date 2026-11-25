const { body } = require("express-validator");
const { stripTags } = require("../utils/sanitize");

exports.contact = [
  body("name").isString().withMessage("Name is required").bail().customSanitizer(stripTags).isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters"),
  body("email").isString().withMessage("Email is required").bail().trim().isEmail().withMessage("Please enter a valid email address").bail().customSanitizer((v) => v.toLowerCase()),
  body("subject").isString().withMessage("Subject is required").bail().customSanitizer(stripTags).isLength({ min: 3, max: 120 }).withMessage("Subject must be 3-120 characters"),
  body("message").isString().withMessage("Message is required").bail().customSanitizer(stripTags).isLength({ min: 10, max: 2000 }).withMessage("Message must be 10-2000 characters"),
];

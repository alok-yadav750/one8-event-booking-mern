const { body } = require("express-validator");
const { stripTags } = require("../utils/sanitize");

const email = () => body("email").isString().withMessage("Email is required").bail().trim().isEmail().withMessage("Please enter a valid email address").bail().customSanitizer((v) => v.toLowerCase());
const strongPassword = (field) =>
  body(field)
    .isString().withMessage("Password is required").bail()
    .isLength({ min: 8, max: 72 }).withMessage("Password must be 8-72 characters")
    .matches(/[A-Za-z]/).withMessage("Password must contain a letter")
    .matches(/\d/).withMessage("Password must contain a number");
const name = () =>
  body("name").isString().withMessage("Name is required").bail().customSanitizer(stripTags).isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters");

exports.register = [name(), email(), strongPassword("password")];

exports.login = [email(), body("password").isString().notEmpty().withMessage("Password is required")];

exports.updateProfile = [
  body("name").optional().isString().customSanitizer(stripTags).isLength({ min: 2, max: 80 }).withMessage("Name must be 2-80 characters"),
  body("currentPassword").optional().isString(),
  body("newPassword").optional().custom((v, { req }) => {
    if (!req.body.currentPassword) throw new Error("Current password is required to set a new password");
    return true;
  }).bail().isString().withMessage("New password must be text")
    .isLength({ min: 8, max: 72 }).withMessage("Password must be 8-72 characters")
    .matches(/[A-Za-z]/).withMessage("Password must contain a letter")
    .matches(/\d/).withMessage("Password must contain a number"),
];

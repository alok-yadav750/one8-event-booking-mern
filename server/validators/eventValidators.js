const { body, query } = require("express-validator");
const Event = require("../models/Event");
const { stripTags } = require("../utils/sanitize");

const urlRule = (field, required) => {
  let chain = body(field);
  chain = required ? chain.exists({ values: "falsy" }).withMessage(`${field} is required`).bail() : chain.optional({ values: "falsy" });
  return chain.isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage(`${field} must be a valid http(s) URL`);
};

// `required` = true for POST (create); false for PUT (partial update)
const eventBody = (required) => {
  const opt = (chain) => (required ? chain : chain.optional());
  return [
    opt(body("title").isString().withMessage("Title is required").bail().customSanitizer(stripTags).isLength({ min: 3, max: 150 }).withMessage("Title must be 3-150 characters")),
    opt(body("description").isString().withMessage("Description is required").bail().customSanitizer(stripTags).isLength({ min: 10, max: 1000 }).withMessage("Description must be 10-1000 characters")),
    opt(body("category").isIn(Event.CATEGORIES).withMessage("Category must be Music, Sports or Shopping")),
    body("city").optional().isString().customSanitizer(stripTags).isLength({ min: 2, max: 80 }).withMessage("City must be 2-80 characters"),
    opt(body("venue").isString().withMessage("Venue is required").bail().customSanitizer(stripTags).isLength({ min: 2, max: 150 }).withMessage("Venue must be 2-150 characters")),
    opt(body("date").isISO8601().withMessage("A valid date and time is required").bail().toDate()),
    opt(body("price").isFloat({ min: 0, max: 1000000 }).withMessage("Price must be between 0 and 1,000,000").bail().toFloat()),
    opt(body("totalTickets").isInt({ min: 1, max: 100000 }).withMessage("Total tickets must be a whole number between 1 and 100,000").bail().toInt()),
    urlRule("image", required),
    urlRule("detailImage", false),
    body("heading").optional({ values: "falsy" }).isString().customSanitizer(stripTags).isLength({ max: 150 }),
    body("details").optional({ values: "falsy" }).isString().customSanitizer(stripTags).isLength({ max: 5000 }).withMessage("Details are too long"),
    body("link.url").optional({ values: "falsy" }).isURL({ protocols: ["http", "https"], require_protocol: true }).withMessage("Link must be a valid http(s) URL"),
    body("link.text").optional({ values: "falsy" }).isString().customSanitizer(stripTags).isLength({ max: 150 }),
    body("link.summary").optional({ values: "falsy" }).isString().customSanitizer(stripTags).isLength({ max: 150 }),
  ];
};

exports.createEvent = eventBody(true);
exports.updateEvent = eventBody(false);

exports.listEvents = [
  query("search").optional().isString().isLength({ max: 100 }).withMessage("Search text is too long"),
  query("category").optional({ values: "falsy" }).isIn(Event.CATEGORIES).withMessage("Invalid category"),
  query("sort").optional({ values: "falsy" }).isIn(["date", "-date", "price", "-price", "newest"]).withMessage("Invalid sort option"),
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive whole number").toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).withMessage("limit must be between 1 and 50").toInt(),
  query("upcoming").optional().isIn(["true", "false"]).withMessage("upcoming must be true or false"),
];

const express = require("express");
const c = require("../controllers/contactController");
const v = require("../validators/contactValidators");
const validate = require("../middleware/validate");
const { contactLimiter } = require("../middleware/rateLimiters");

const router = express.Router();
router.post("/", contactLimiter, v.contact, validate, c.createMessage);
module.exports = router;

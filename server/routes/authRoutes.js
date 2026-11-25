const express = require("express");
const c = require("../controllers/authController");
const v = require("../validators/authValidators");
const validate = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { authLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post("/register", authLimiter, v.register, validate, c.register);
router.post("/login", authLimiter, v.login, validate, c.login);
router.get("/me", protect, c.getMe);
router.put("/me", protect, v.updateProfile, validate, c.updateMe);

module.exports = router;

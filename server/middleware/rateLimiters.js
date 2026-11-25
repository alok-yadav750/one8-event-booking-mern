const rateLimit = require("express-rate-limit");

const skip = () => process.env.DISABLE_RATE_LIMIT === "true";
const make = (windowMs, limit, message) =>
  rateLimit({ windowMs, limit, standardHeaders: true, legacyHeaders: false, skip, message: { message } });

// Limits are read when the request arrives (so tests can change them with env vars)
exports.authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: () => Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  skip,
  message: { message: "Too many login/registration attempts. Please try again in 15 minutes." },
});
exports.contactLimiter = make(60 * 60 * 1000, 10, "Too many messages sent. Please try again later.");
exports.apiLimiter = make(15 * 60 * 1000, 600, "Too many requests. Please slow down.");

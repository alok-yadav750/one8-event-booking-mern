const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoSanitize = require("express-mongo-sanitize");
const mongoose = require("mongoose");
const { notFound, errorHandler } = require("./middleware/errorHandler");
const { apiLimiter } = require("./middleware/rateLimiters");

// app.js builds the Express app WITHOUT starting it, so the tests can import it directly.
const app = express();

if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY)); // needed for correct client IPs behind a proxy

app.use(helmet()); // secure HTTP headers

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim()).filter(Boolean);
// In development "localhost" and "127.0.0.1" are the same machine, but browsers treat them as different origins.
// Allow both so the app works whichever address the student opens. (Not done in production: list exact origins there.)
if (process.env.NODE_ENV !== "production") {
  allowedOrigins.slice().forEach((o) => {
    if (o.includes("//localhost")) allowedOrigins.push(o.replace("//localhost", "//127.0.0.1"));
  });
}
app.use(
  cors({
    origin(origin, callback) {
      // no Origin header = curl / server-to-server / same-origin: allowed
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Not allowed by CORS"));
    },
  })
);

app.use(express.json({ limit: "10kb" })); // small body limit: protects against huge payloads
app.use(mongoSanitize()); // removes keys starting with "$" or containing "." (NoSQL-injection protection)
app.use("/api", apiLimiter);

app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({ status: dbConnected ? "ok" : "database unavailable" });
});

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/events", require("./routes/eventRoutes"));
app.use("/api/bookings", require("./routes/bookingRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/contact", require("./routes/contactRoutes"));

app.use(notFound);
app.use(errorHandler);

module.exports = app;

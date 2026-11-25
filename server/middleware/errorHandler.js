const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Central error handler: every error in the app ends up here and becomes a clean JSON response.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.isApiError) {
    return res.status(err.statusCode).json({ message: err.message, ...(err.details && { errors: err.details }) });
  }
  if (err.name === "ValidationError") {
    // Mongoose schema validation
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return res.status(400).json({ message: errors.map((e) => e.message).join(", "), errors });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err.code === 11000) {
    // MongoDB duplicate key (unique index)
    const field = Object.keys(err.keyPattern || {})[0] || "value";
    return res.status(409).json({ message: `That ${field} is already in use` });
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return res.status(401).json({ message: "Your session is invalid or has expired. Please log in again." });
  }
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON body" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request body is too large" });
  if (err.message === "Not allowed by CORS") return res.status(403).json({ message: "Origin not allowed" });

  console.error(err);
  // Never leak internal details to the client
  res.status(500).json({ message: "Server error" });
};

module.exports = { notFound, errorHandler };

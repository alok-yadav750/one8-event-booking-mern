const jwt = require("jsonwebtoken");

// The token only contains the user id. Role is always read fresh from the database,
// so demoting/deleting a user takes effect immediately.
exports.signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    algorithm: "HS256",
  });

exports.verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

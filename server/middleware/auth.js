const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("./asyncHandler");
const { verifyToken } = require("../utils/token");

// protect: request must carry  "Authorization: Bearer <jwt>"  for an existing user.
exports.protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw new ApiError(401, "Authentication required. Please log in.");

  const payload = verifyToken(token); // throws if the signature is wrong or the token expired -> 401
  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, "The account for this token no longer exists.");

  req.user = user; // available to every later middleware/controller
  next();
});

// authorize("admin"): only the listed roles may continue (must run AFTER protect)
exports.authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission to perform this action."));
    }
    next();
  };

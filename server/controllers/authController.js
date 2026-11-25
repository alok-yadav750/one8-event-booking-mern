const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../middleware/asyncHandler");
const { signToken } = require("../utils/token");

// A throw-away hash so that "unknown email" takes as long as "wrong password" (prevents user enumeration by timing)
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 4);

const authResponse = (res, status, user) => res.status(status).json({ token: signToken(user._id), user });

// POST /api/auth/register   body: { name, email, password }
// NOTE: role is NEVER read from the request. Everyone who registers is a normal "user".
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw new ApiError(409, "An account with this email already exists");
  const user = await User.create({ name, email, password, role: "user" }); // password is hashed in the model's pre-save hook
  authResponse(res, 201, user);
});

// POST /api/auth/login   body: { email, password }
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password"); // password is hidden by default
  const ok = user ? await user.comparePassword(password) : (await bcrypt.compare(password, DUMMY_HASH), false);
  if (!ok) throw new ApiError(401, "Invalid email or password"); // same message for both cases on purpose
  authResponse(res, 200, user);
});

// GET /api/auth/me  (protected)
exports.getMe = asyncHandler(async (req, res) => res.json({ user: req.user }));

// PUT /api/auth/me  (protected)   body: { name?, currentPassword?, newPassword? }
exports.updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+password");
  const { name, currentPassword, newPassword } = req.body;
  if (name) user.name = name;
  if (newPassword) {
    if (!(await user.comparePassword(currentPassword))) throw new ApiError(400, "Current password is incorrect");
    user.password = newPassword; // hashed again by the pre-save hook
  }
  await user.save();
  res.json({ user });
});

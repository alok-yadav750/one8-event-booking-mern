const express = require("express");
const admin = require("../controllers/adminController");
const bookings = require("../controllers/bookingController");
const v = require("../validators/bookingValidators");
const validate = require("../middleware/validate");
const validateObjectId = require("../middleware/validateObjectId");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// One line protects EVERY admin route below
router.use(protect, authorize("admin"));

router.get("/stats", admin.getStats);
router.get("/users", admin.listUsers);
router.get("/messages", admin.listMessages);
router.patch("/messages/:id/read", validateObjectId, admin.markMessageRead);
router.get("/bookings", v.listBookings, validate, bookings.adminListBookings);
router.patch("/bookings/:id/status", validateObjectId, v.updateStatus, validate, bookings.adminUpdateBooking);

module.exports = router;

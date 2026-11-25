const express = require("express");
const c = require("../controllers/bookingController");
const v = require("../validators/bookingValidators");
const validate = require("../middleware/validate");
const validateObjectId = require("../middleware/validateObjectId");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.use(protect); // every booking route requires login

router.post("/", v.createBooking, validate, c.createBooking);
router.get("/my", v.listBookings, validate, c.getMyBookings); // must be before "/:id"
router.get("/:id", validateObjectId, c.getBookingById);
router.patch("/:id/cancel", validateObjectId, c.cancelBooking);

module.exports = router;

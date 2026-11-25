const express = require("express");
const c = require("../controllers/eventController");
const v = require("../validators/eventValidators");
const validate = require("../middleware/validate");
const validateObjectId = require("../middleware/validateObjectId");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// Public
router.get("/", v.listEvents, validate, c.getEvents);
router.get("/:id", validateObjectId, c.getEventById);

// Admin only: protect (must be logged in) -> authorize("admin") (must have the admin role)
router.post("/", protect, authorize("admin"), v.createEvent, validate, c.createEvent);
router.put("/:id", protect, authorize("admin"), validateObjectId, v.updateEvent, validate, c.updateEvent);
router.delete("/:id", protect, authorize("admin"), validateObjectId, c.deleteEvent);

module.exports = router;

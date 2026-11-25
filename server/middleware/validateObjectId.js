const mongoose = require("mongoose");

// Rejects invalid ids such as /api/events/abc with a clean 400 error
module.exports = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid id" });
  }
  next();
};

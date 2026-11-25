require("dotenv").config();
const validateEnv = require("./config/env");
const connectDB = require("./config/db");

try {
  validateEnv();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = require("./app");
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`)))
  .catch((err) => {
    console.error("Could not start server:", err.message);
    console.error("Check that MongoDB is running and MONGO_URI in server/.env is correct.");
    process.exit(1);
  });

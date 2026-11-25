// Runs before every test file. Test-only settings (never real secrets).
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-only-secret-test-only-secret-test-only-secret";
process.env.JWT_EXPIRES_IN = "1h";
process.env.BCRYPT_ROUNDS = "4"; // fast hashing in tests
process.env.DISABLE_RATE_LIMIT = "true";
process.env.CLIENT_URL = "http://localhost:5173";
// Tests use their OWN database. Override with MONGO_URI_TEST if your MongoDB is elsewhere.
process.env.MONGO_URI = process.env.MONGO_URI_TEST || "mongodb://127.0.0.1:27017/one8_test";

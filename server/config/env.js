// Fails fast with a clear message if the server is started with missing/unsafe settings.
module.exports = function validateEnv() {
  const problems = [];
  if (!process.env.MONGO_URI) problems.push("MONGO_URI is missing");
  const secret = process.env.JWT_SECRET || "";
  if (secret.length < 32 || secret.startsWith("replace_with")) {
    problems.push(
      "JWT_SECRET must be a random string of at least 32 characters. Generate one with:\n" +
        "  node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\""
    );
  }
  if (problems.length) {
    throw new Error("Invalid configuration in server/.env:\n - " + problems.join("\n - "));
  }
};

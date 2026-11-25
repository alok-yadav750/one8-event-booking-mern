const crypto = require("crypto");

// No 0/O/1/I so the code is easy to read out loud. 31 symbols ^ 8 = ~850 billion combinations.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

// Example: ONE8-7K2M9QXA  (cryptographically random, not guessable like a counter)
module.exports = function generateReference() {
  let code = "";
  for (let i = 0; i < 8; i++) code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  return `ONE8-${code}`;
};

// Sends errors from async controllers to the error handler (no try/catch needed everywhere)
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

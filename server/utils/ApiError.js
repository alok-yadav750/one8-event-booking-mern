// An Error that carries an HTTP status code. Controllers `throw new ApiError(404, "...")`
// and the central error handler turns it into a JSON response.
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isApiError = true;
  }
}
module.exports = ApiError;

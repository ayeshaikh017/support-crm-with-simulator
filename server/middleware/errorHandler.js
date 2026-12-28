// Every error leaves the API as JSON: { "message": "..." }.

const HttpError = require("../utils/httpError");

const notFound = (req, res) => {
  res.status(404).json({ message: "Route not found" });
};

// Express recognises an error handler by its four arguments.
// eslint-disable-next-line no-unused-vars
const errorHandler = (error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return res.status(400).json({ message: "Invalid input" });
  }

  // Messages we wrote ourselves are safe to show, including AI service errors.
  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }

  const status = error.status || 500;

  if (status >= 500) {
    console.error(`${req.method} ${req.originalUrl} failed:`, error);

    return res
      .status(500)
      .json({ message: res.locals.failureMessage || "Something went wrong" });
  }

  return res.status(status).json({ message: error.message });
};

module.exports = { notFound, errorHandler };

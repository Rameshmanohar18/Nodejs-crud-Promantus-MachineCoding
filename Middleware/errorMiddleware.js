import AppError from "../Utils/AppError.js";

/**
 * Centralized Global Error Handling Middleware
 */
const errorHandler = (err, req, res, _next) => {
  let error = err;

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    error = new AppError("Request body contains invalid JSON", 400);
  }

  // Handle Invalid MongoDB ObjectId (CastError)
  if (err.name === "CastError") {
    const message = `Invalid ${err.path}: ${err.value}`;
    error = new AppError(message, 400);
  }

  // Handle MongoDB Duplicate Key (E11000)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    const message = `Duplicate value entered for '${field}'. Please use another value.`;
    error = new AppError(message, 409);
  }

  // Handle Mongoose Validation Errors
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((val) => val.message);
    error = new AppError(`Validation error: ${messages.join(", ")}`, 400);
  }

  // Handle JWT Errors
  if (err.name === "JsonWebTokenError") {
    error = new AppError("Invalid token. Please log in again.", 401);
  }
  if (err.name === "TokenExpiredError") {
    error = new AppError("Your token has expired. Please log in again.", 401);
  }

  const statusCode = error.statusCode || 500;
  const message = error.isOperational
    ? error.message
    : statusCode < 500
      ? error.message
      : "Internal Server Error";

  // Log error for developers
  if (process.env.NODE_ENV !== "test") {
    console.error(`❌ [${req.method}] ${req.originalUrl} - Error:`, err.message || err);
  }

  res.status(statusCode).json({
    status: error.status || "error",
    message,
    requestId: req.requestId,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};

export default errorHandler;

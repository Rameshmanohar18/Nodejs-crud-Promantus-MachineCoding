export const errorHandler = (error, req, res, _next) => {
  req.log?.error("request failed", {
    errorName: error.name,
    errorMessage: error.message,
    stack: error.stack,
  });
  if (res.headersSent) return;
  let status = error.statusCode || error.status;
  let message = error.message;
  if (error.code === 11000) {
    status = 409;
    message = "A record with one of these unique values already exists";
  } else if (error.name === "CastError") {
    status = 400;
    message = "Invalid identifier format";
  } else if (error.name === "ValidationError") {
    status = 400;
  } else if (error instanceof SyntaxError && error.status === 400) {
    status = 400;
    message = "Request body contains invalid JSON";
  }
  status ||= error.name === "MulterError" ? (error.code === "LIMIT_FILE_SIZE" ? 413 : 400) : 500;
  res.status(status).json({
    status: status >= 500 ? "error" : "fail",
    message: status >= 500 && !error.isOperational ? "Internal Server Error" : message,
    requestId: req.id,
  });
};

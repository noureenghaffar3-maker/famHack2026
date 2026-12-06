function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message || "Internal server error";

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  }
  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}`;
  }
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {}).join(", ");
    message = `Duplicate value for ${field || "unique field"}`;
  }
  if (err.code === "LIMIT_FILE_SIZE") {
    status = 413;
    message = "File is too large";
  }

  if (status >= 500) {
    console.error("[error]", err);
  }

  res.status(status).json({ message });
}

module.exports = { notFound, errorHandler };

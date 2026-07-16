export function notFound(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

export function errorHandler(error, _req, res, _next) {
  const status = error.name === "ValidationError" ? 400 : error.name === "JsonWebTokenError" ? 401 : error.statusCode || 500;
  if (status >= 500) console.error(error);
  res.status(status).json({ success: false, message: status >= 500 ? "An unexpected server error occurred" : error.message, details: error.details });
}

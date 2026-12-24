import { ApiError } from "../utils/ApiError.js";

const isHttpErrorStatus = (statusCode) =>
  Number.isInteger(statusCode) && statusCode >= 400 && statusCode <= 599;

export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  const isApiError = err instanceof ApiError;
  const isPayloadTooLarge = err?.type === "entity.too.large";
  const isInvalidJson = err?.type === "entity.parse.failed";
  const statusCode = isApiError && isHttpErrorStatus(err.statusCode)
    ? err.statusCode
    : isPayloadTooLarge
      ? 413
      : isInvalidJson
        ? 400
      : 500;
  if (process.env.NODE_ENV === "development" && statusCode >= 500) {
    console.error("Unhandled OTIUM request error", {
      method: req.method,
      path: req.originalUrl,
      error: err,
    });
  }
  const message = isApiError
    ? err.message
    : isPayloadTooLarge
      ? "Request body too large"
      : isInvalidJson
        ? "Invalid JSON request body"
        : "Internal Server Error";
  const errors = isApiError ? err.errors : [];

  return res.status(statusCode).json({
    data: null,
    statusCode,
    message,
    success: false,
    errors,
  });
};

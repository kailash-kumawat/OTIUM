import { config } from "../config/env.config.js";
import { ApiError } from "../utils/ApiError.js";

const safeMethods = new Set(["GET", "HEAD", "OPTIONS"]);

export const verifyRequestOrigin = (req, res, next) => {
  if (safeMethods.has(req.method)) return next();

  const origin = req.get("Origin");
  const hasAuthCookies = Boolean(req.cookies?.accessToken || req.cookies?.refreshToken);
  if ((origin && origin !== config.corsOrigin) || (hasAuthCookies && !origin)) {
    return next(new ApiError(403, "Request origin is not allowed"));
  }
  return next();
};

import { ApiError } from "./ApiError.js";

export const requireEmail = (email) => {
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ApiError(400, "Enter a valid email address");
  }
};

export const requireNewPassword = (password) => {
  if (typeof password !== "string" || !password.trim() || password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new ApiError(400, "Password must be at least 8 characters and at most 72 bytes");
  }
};

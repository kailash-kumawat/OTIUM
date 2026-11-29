import { getTokenExpiresAt } from "./jwt.js";

const baseCookieOptions = (nodeEnv) => {
  const isProduction = nodeEnv === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
};

const getMaxAge = (token) =>
  Math.max(0, getTokenExpiresAt(token).getTime() - Date.now());

export const getAuthCookieOptions = (nodeEnv, accessToken, refreshToken) => {
  const base = baseCookieOptions(nodeEnv);

  return {
    accessToken: {
      ...base,
      maxAge: getMaxAge(accessToken),
    },
    refreshToken: {
      ...base,
      maxAge: getMaxAge(refreshToken),
    },
  };
};

export const getClearAuthCookieOptions = (nodeEnv) =>
  baseCookieOptions(nodeEnv);

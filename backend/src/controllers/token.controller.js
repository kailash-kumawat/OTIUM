import { ApiError, ApiResponse, asyncHandler } from "../utils/index.js";
import * as tokenService from "../services/token.service.js";
import { config } from "../config/env.config.js";
import { getAuthCookieOptions } from "../utils/authCookieOptions.js";

export const refreshAccessToken = asyncHandler(async (req, res) => {
  const incomingRefreshToken = req.cookies?.refreshToken;

  if (!incomingRefreshToken) {
    throw new ApiError(401, "Invalid or expired refresh token");
  }

  const { accessToken, refreshToken } =
    await tokenService.refreshAccessToken(incomingRefreshToken);

  const cookieOptions = getAuthCookieOptions(
    config.nodeEnv,
    accessToken,
    refreshToken,
  );

  return res
    .status(200)
    .cookie("accessToken", accessToken, cookieOptions.accessToken)
    .cookie("refreshToken", refreshToken, cookieOptions.refreshToken)
    .json(new ApiResponse(200, {}, "Access token refreshed successfully"));
});

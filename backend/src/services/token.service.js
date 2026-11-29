import jwt from "jsonwebtoken";
import { config } from "../config/env.config.js";
import {
  ApiError,
  generateAccessAndRefreshTokens,
  getTokenExpiresAt,
  hashToken,
} from "../utils/index.js";
import { prisma } from "../db/index.js";

const invalidRefreshToken = () =>
  new ApiError(401, "Invalid or expired refresh token");

export const refreshAccessToken = async (incomingRefreshToken) => {
  let decoded;
  try {
    decoded = jwt.verify(incomingRefreshToken, config.refreshTokenSecret);
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      throw invalidRefreshToken();
    }
    throw error;
  }

  if (!decoded || typeof decoded !== "object" || typeof decoded.id !== "string") {
    throw invalidRefreshToken();
  }

  const hashedRefreshToken = hashToken(incomingRefreshToken);
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const session = await tx.session.findFirst({
      where: {
        userId: decoded.id,
        refresh_token: hashedRefreshToken,
        revoked_at: null,
        expired_at: { gt: now },
      },
      select: { id: true },
    });

    if (!session) {
      throw invalidRefreshToken();
    }

    const user = await tx.user.findFirst({
      where: { id: decoded.id, deleted_at: null },
      select: { id: true, email: true },
    });

    if (!user) {
      throw invalidRefreshToken();
    }

    const { accessToken, refreshToken } =
      generateAccessAndRefreshTokens(user);
    const refreshTokenExpiresAt = getTokenExpiresAt(refreshToken);

    const revokedSession = await tx.session.updateMany({
      where: {
        id: session.id,
        revoked_at: null,
        expired_at: { gt: now },
      },
      data: { revoked_at: now },
    });

    if (revokedSession.count !== 1) {
      throw invalidRefreshToken();
    }

    await tx.session.create({
      data: {
        userId: user.id,
        refresh_token: hashToken(refreshToken),
        expired_at: refreshTokenExpiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
    };
  });
};

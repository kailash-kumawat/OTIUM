import { prisma, Prisma } from "../db/index.js";
import bcrypt from "bcrypt";
import crypto from "crypto";
import {
  ApiError,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
  getTokenExpiresAt,
  generateAccessAndRefreshTokens,
  hashToken,
  sendPasswordResetEmail,
} from "../utils/index.js";
import { config } from "../config/env.config.js";

export const createUser = async ({ name, email, password }) => {
  const existingUser = await prisma.user.findFirst({
    where: {
      email: email,
    },
    select: { id: true },
  });

  if (existingUser) {
    throw new ApiError(409, "User already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  // TODO: signup not tested with consent.
  try {
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
        },
        select: {
          id: true,
          name: true,
          email: true,
          created_at: true,
        },
      });

      await tx.consent.createMany({
        data: [
          { userId: user.id, type: "terms", version: config.termsVersion },
          {
            userId: user.id,
            type: "data_processing",
            version: config.privacyVersion,
          },
        ],
      });

      return user;
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ApiError(409, "User already exists");
    }
    throw error;
  }
};

export const logInUser = async ({ email, password }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      deleted_at: true,
    },
  });

  if (!existingUser || existingUser.deleted_at !== null) {
    throw new ApiError(401, "Invalid email or password");
  }

  const isPasswordCorrect = await bcrypt.compare(
    password,
    existingUser.password,
  );

  if (!isPasswordCorrect) {
    throw new ApiError(401, "Invalid email or password");
  }

  const { password: _, deleted_at: __, ...safeUser } = existingUser;

  const { accessToken, refreshToken } =
    generateAccessAndRefreshTokens(safeUser);

  const expiresAtDate = getTokenExpiresAt(refreshToken);
  const hashedRefreshToken = hashToken(refreshToken);

  await prisma.session.create({
    data: {
      userId: safeUser.id,
      refresh_token: hashedRefreshToken,
      expired_at: expiresAtDate,
    },
  });

  const { accessToken: accessTokenOptions, refreshToken: refreshTokenOptions } =
    getAuthCookieOptions(config.nodeEnv, accessToken, refreshToken);

  return {
    safeUser,
    accessToken,
    refreshToken,
    accessTokenOptions,
    refreshTokenOptions,
  };
};

export const logOutUser = async (userId, refreshToken) => {
  if (typeof refreshToken === "string" && refreshToken.length > 0) {
    const session = await prisma.session.findFirst({
      where: {
        userId,
        refresh_token: hashToken(refreshToken),
        revoked_at: null,
      },
      select: { id: true },
    });

    if (session) {
      await prisma.session.updateMany({
        where: { id: session.id, revoked_at: null },
        data: { revoked_at: new Date() },
      });
    }
  }

  return getClearAuthCookieOptions(config.nodeEnv);
};

export const getUser = async (userId) => {
  return await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      preference: true,
      dob: true,
      profession: true,
    },
  });
};

export const updateUser = async ({ name, email, dob, profession }, userId) => {
  return await prisma.user.update({
    where: {
      id: userId,
    },
    data: {
      name,
      email,
      dob,
      profession,
    },
    select: {
      id: true,
      name: true,
      email: true,
      dob: true,
      profession: true,
    },
  });
};

export const updateUserPassword = async (
  { oldPassword, newPassword },
  userId,
) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  const isOldPasswordCorrect = await bcrypt.compare(oldPassword, user.password);

  if (!isOldPasswordCorrect) {
    throw new ApiError(401, "Old password is incorrect");
  }

  const hashedNewPassword = await bcrypt.hash(newPassword, 10);

  return await prisma.user.update({
    where: { id: userId },
    data: {
      password: hashedNewPassword,
    },
    select: { id: true },
  });
};

export const resetPasswordLink = async (email) => {
  const user = await prisma.user.findFirst({
    where: { email, deleted_at: null },
  });

  if (!user) {
    return "if that email exists, we've sent a reset link";
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  await prisma.passwordReset.create({
    data: {
      userId: user.id,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 30 * 60 * 1000),
    },
  });

  const resetLink = new URL("/reset-password", config.frontendUrl);
  resetLink.searchParams.set("token", rawToken);
  resetLink.searchParams.set("email", user.email);
  await sendPasswordResetEmail(user.email, resetLink.toString());
};

export const resetPassword = async (token, email, newPassword) => {
  const user = await prisma.user.findFirst({ where: { email, deleted_at: null } });
  if (!user) {
    throw new ApiError(400, "Invalid or expired reset link");
  }

  const tokenHash = hashToken(token);

  const resetRecord = await prisma.passwordReset.findFirst({
    where: {
      userId: user.id,
      token_hash: tokenHash,
      used_at: null,
      expires_at: { gt: new Date() },
    },
  });

  if (!resetRecord) {
    throw new ApiError(400, "Invalid or expired reset link");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await prisma.$transaction(async (tx) => {
    const usedAt = new Date();
    const consumed = await tx.passwordReset.updateMany({
      where: { id: resetRecord.id, used_at: null, expires_at: { gt: usedAt } },
      data: { used_at: usedAt },
    });
    if (consumed.count !== 1) {
      throw new ApiError(400, "Invalid or expired reset link");
    }
    await tx.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });
    await tx.session.updateMany({
      where: { userId: user.id, revoked_at: null },
      data: { revoked_at: usedAt },
    });
  });
};

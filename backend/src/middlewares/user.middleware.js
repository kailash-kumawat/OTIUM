import jwt from "jsonwebtoken";
import { prisma } from "../db/index.js";
import { config } from "../config/env.config.js";
import { ApiError, asyncHandler } from "../utils/index.js";

const authenticationErrorMessage =
  "Your session has ended. Please log in again to continue.";

export const verifyJwt = asyncHandler(async (req, res, next) => {
  const cookieToken = req.cookies?.accessToken;
  const authorization = req.header("Authorization");
  const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = cookieToken || bearerToken;

  if (typeof token !== "string" || token.length === 0) {
    throw new ApiError(401, "Unauthorized request");
  }

  let decodedToken;
  try {
    decodedToken = jwt.verify(token, config.accessTokenSecret);
  } catch (error) {
    if (
      error instanceof jwt.JsonWebTokenError ||
      error instanceof jwt.NotBeforeError
    ) {
      throw new ApiError(401, authenticationErrorMessage);
    }
    throw error;
  }

  if (
    !decodedToken ||
    typeof decodedToken !== "object" ||
    typeof decodedToken.id !== "string" ||
    decodedToken.id.length === 0
  ) {
    throw new ApiError(401, authenticationErrorMessage);
  }

  const user = await prisma.user.findFirst({
    where: { id: decodedToken.id, deleted_at: null },
    select: {
      id: true,
      name: true,
      email: true,
      profession: true,
      dob: true,
      preference: true,
      created_at: true,
      updated_at: true,
      deleted_at: true,
    },
  });

  if (!user) {
    throw new ApiError(401, authenticationErrorMessage);
  }

  req.user = user;
  return next();
});

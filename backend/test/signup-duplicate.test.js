import assert from "node:assert/strict";
import { after, test } from "node:test";
import { ApiError } from "../src/utils/ApiError.js";

process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/otium_test";
process.env.CORS_ORIGIN ??= "http://localhost:5173";
process.env.ACCESS_TOKEN_SECRET ??= "test-access-secret";
process.env.ACCESS_TOKEN_EXPIRY ??= "15m";
process.env.REFRESH_TOKEN_SECRET ??= "test-refresh-secret";
process.env.REFRESH_TOKEN_EXPIRY ??= "7d";
process.env.NODE_ENV ??= "test";
process.env.EMAILJS_SERVICE_ID ??= "test-service";
process.env.EMAILJS_TEMPLATE_ID ??= "test-template";
process.env.EMAILJS_PUBLIC_KEY ??= "test-public";
process.env.EMAILJS_PRIVATE_KEY ??= "test-private";
process.env.TERMS_VERSION ??= "test-terms";
process.env.PRIVACY_VERSION ??= "test-privacy";

const [{ prisma, Prisma }, { createUser }] = await Promise.all([
  import("../src/db/index.js"),
  import("../src/services/user.service.js"),
]);

const originalFindFirst = prisma.user.findFirst;
const originalTransaction = prisma.$transaction;

after(() => {
  prisma.user.findFirst = originalFindFirst;
  prisma.$transaction = originalTransaction;
  return prisma.$disconnect();
});

test("signup maps Prisma unique constraint errors to the existing 409 ApiError", async () => {
  prisma.user.findFirst = async () => null;
  prisma.$transaction = async () => {
    throw new Prisma.PrismaClientKnownRequestError(
      "Unique constraint failed",
      { code: "P2002", clientVersion: "test" },
    );
  };

  await assert.rejects(
    createUser({
      name: "Test User",
      email: "duplicate@example.invalid",
      password: "test-password",
    }),
    (error) =>
      error instanceof ApiError &&
      error.statusCode === 409 &&
      error.message === "User already exists",
  );
});

test("signup rethrows non-duplicate errors unchanged", async () => {
  const transactionError = new Error("transaction unavailable");
  prisma.user.findFirst = async () => null;
  prisma.$transaction = async () => {
    throw transactionError;
  };

  await assert.rejects(
    createUser({
      name: "Test User",
      email: "user@example.invalid",
      password: "test-password",
    }),
    (error) => error === transactionError,
  );
});

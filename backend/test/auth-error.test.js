import assert from "node:assert/strict";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import { ApiError } from "../src/utils/ApiError.js";
import { asyncHandler } from "../src/utils/asyncHandler.js";
import { errorHandler } from "../src/middlewares/error.middleware.js";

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

const [{ verifyJwt }, { prisma }, { config }] = await Promise.all([
  import("../src/middlewares/user.middleware.js"),
  import("../src/db/index.js"),
  import("../src/config/env.config.js"),
]);
const { default: app } = await import("../app.js");

const originalFindFirst = prisma.user.findFirst;
after(() => {
  prisma.user.findFirst = originalFindFirst;
  return prisma.$disconnect();
});

function invokeMiddleware(req) {
  return new Promise((resolve) => {
    verifyJwt(req, {}, (error) => resolve({ error, user: req.user }));
  });
}

function mockUserLookup(lookup) {
  prisma.user.findFirst = lookup;
}

test("missing and invalid credentials return 401 ApiErrors", async () => {
  const missing = await invokeMiddleware({
    cookies: {},
    header: () => undefined,
  });
  assert.equal(missing.error.statusCode, 401);
  assert.equal(missing.error.message, "Unauthorized request");

  const invalid = await invokeMiddleware({
    cookies: { accessToken: "not-a-jwt" },
    header: () => undefined,
  });
  assert.equal(invalid.error.statusCode, 401);
  assert.match(invalid.error.message, /session has ended/i);
});

test("expired credentials return 401", async () => {
  const expiredToken = jwt.sign(
    { id: "user-1" },
    config.accessTokenSecret,
    { expiresIn: -1 },
  );
  const result = await invokeMiddleware({
    cookies: { accessToken: expiredToken },
    header: () => undefined,
  });

  assert.equal(result.error.statusCode, 401);
});

test("unexpected JWT verification failures are not mislabeled as 401", async () => {
  const internalError = new Error("verification configuration failure");
  const originalVerify = jwt.verify;
  jwt.verify = () => {
    throw internalError;
  };
  try {
    const result = await invokeMiddleware({
      cookies: { accessToken: "token" },
      header: () => undefined,
    });
    assert.equal(result.error, internalError);
  } finally {
    jwt.verify = originalVerify;
  }
});

test("bearer auth loads the active database user without password fields", async () => {
  let lookupArgs;
  mockUserLookup(async (args) => {
    lookupArgs = args;
    return {
      id: "user-from-token",
      name: "Test User",
      email: "test@example.invalid",
      deleted_at: null,
    };
  });
  const token = jwt.sign({ id: "user-from-token" }, config.accessTokenSecret);
  const req = {
    cookies: {},
    body: { userId: "attacker-controlled-id" },
    header: (name) =>
      name === "Authorization" ? `Bearer ${token}` : undefined,
  };

  const result = await invokeMiddleware(req);

  assert.equal(result.error, undefined);
  assert.equal(result.user.id, "user-from-token");
  assert.equal("password" in result.user, false);
  assert.equal(lookupArgs.where.id, "user-from-token");
  assert.equal(lookupArgs.where.deleted_at, null);
});

test("cookie auth remains supported", async () => {
  mockUserLookup(async () => ({
    id: "cookie-user",
    name: "Cookie User",
    email: "cookie@example.invalid",
    deleted_at: null,
  }));
  const token = jwt.sign({ id: "cookie-user" }, config.accessTokenSecret);
  const result = await invokeMiddleware({
    cookies: { accessToken: token },
    header: () => undefined,
  });

  assert.equal(result.error, undefined);
  assert.equal(result.user.id, "cookie-user");
});

test("deleted or missing database users are rejected", async () => {
  mockUserLookup(async () => null);
  const token = jwt.sign({ id: "deleted-user" }, config.accessTokenSecret);
  const result = await invokeMiddleware({
    cookies: { accessToken: token },
    header: () => undefined,
  });

  assert.equal(result.error.statusCode, 401);
});

test("database errors are passed through instead of converted to 401", async () => {
  const databaseError = new Error("database unavailable");
  mockUserLookup(async () => {
    throw databaseError;
  });
  const token = jwt.sign({ id: "user-1" }, config.accessTokenSecret);
  const result = await invokeMiddleware({
    cookies: { accessToken: token },
    header: () => undefined,
  });

  assert.equal(result.error, databaseError);
});

test("ApiErrors from the user lookup retain their status and message", async () => {
  const forbiddenError = new ApiError(403, "Access disabled");
  mockUserLookup(async () => {
    throw forbiddenError;
  });
  const token = jwt.sign({ id: "user-1" }, config.accessTokenSecret);
  const result = await invokeMiddleware({
    cookies: { accessToken: token },
    header: () => undefined,
  });

  assert.equal(result.error, forbiddenError);
  assert.equal(result.error.statusCode, 403);
  assert.equal(result.error.message, "Access disabled");
});

test("central handler preserves ApiError fields in the ApiResponse shape", () => {
  const response = responseRecorder();
  const error = new ApiError(422, "Invalid entry", ["content is required"]);

  errorHandler(error, {}, response, () => {});

  assert.equal(response.statusCode, 422);
  assert.deepEqual(response.body, {
    data: null,
    statusCode: 422,
    message: "Invalid entry",
    success: false,
    errors: ["content is required"],
  });
});

test("central handler preserves non-array ApiError errors values", () => {
  const response = responseRecorder();
  const details = { field: "email", issue: "invalid" };

  errorHandler(new ApiError(400, "Invalid request", details), {}, response, () => {});

  assert.equal(response.body.errors, details);
});

test("unexpected errors return a safe generic 500", () => {
  const response = responseRecorder();

  errorHandler(new Error("database password leaked"), {}, response, () => {});

  assert.equal(response.statusCode, 500);
  assert.equal(response.body.message, "Internal Server Error");
  assert.deepEqual(response.body.errors, []);
  assert.equal(JSON.stringify(response.body).includes("database password"), false);
});

test("errors after headers are sent are delegated", () => {
  const response = { headersSent: true };
  const error = new Error("stream failed");
  let forwardedError;

  errorHandler(error, {}, response, (forwarded) => {
    forwardedError = forwarded;
  });

  assert.equal(forwardedError, error);
});

test("asyncHandler forwards rejected controller promises", async () => {
  const controllerError = new Error("controller failed");
  const handler = asyncHandler(async () => {
    throw controllerError;
  });
  const receivedError = new Promise((resolve) => {
    handler({}, {}, (error) => resolve(error));
  });

  assert.equal(await receivedError, controllerError);
});

test("app registers the central error handler after its routes", () => {
  const finalLayer = app.router.stack.at(-1);
  assert.equal(finalLayer.handle, errorHandler);
});

function responseRecorder() {
  return {
    statusCode: undefined,
    body: undefined,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

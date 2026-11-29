import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createHash } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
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

const [
  { prisma },
  { config },
  { logInUser, logOutUser },
  { refreshAccessToken: refreshService },
  { refreshAccessToken: refreshController },
  { default: userRoutes },
] = await Promise.all([
  import("../src/db/index.js"),
  import("../src/config/env.config.js"),
  import("../src/controllers/user.controller.js"),
  import("../src/services/token.service.js"),
  import("../src/controllers/token.controller.js"),
  import("../src/routes/user.routes.js"),
]);

const originals = {
  userFindUnique: prisma.user.findUnique,
  userFindFirst: prisma.user.findFirst,
  sessionCreate: prisma.session.create,
  sessionFindFirst: prisma.session.findFirst,
  sessionUpdateMany: prisma.session.updateMany,
  transaction: prisma.$transaction,
};

after(() => {
  prisma.user.findUnique = originals.userFindUnique;
  prisma.user.findFirst = originals.userFindFirst;
  prisma.session.create = originals.sessionCreate;
  prisma.session.findFirst = originals.sessionFindFirst;
  prisma.session.updateMany = originals.sessionUpdateMany;
  prisma.$transaction = originals.transaction;
  return prisma.$disconnect();
});

test("active login issues both cookies and stores only the refresh-token hash", async () => {
  const passwordHash = await bcrypt.hash("correct-password", 4);
  let savedSession;
  prisma.user.findUnique = async (args) => {
    assert.deepEqual(args.where, { email: "active@example.invalid" });
    assert.equal(args.select.deleted_at, true);
    return {
      id: "active-user",
      name: "Active User",
      email: "active@example.invalid",
      password: passwordHash,
      deleted_at: null,
    };
  };
  prisma.session.create = async ({ data }) => {
    savedSession = data;
    return data;
  };

  const response = await invokeController(logInUser, {
    body: { email: "active@example.invalid", password: "correct-password" },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(response.cookies.map(({ name }) => name).join(","), "accessToken,refreshToken");
  assert.equal(response.body.success, true);
  assert.equal("password" in response.body.data, false);
  assert.equal("deleted_at" in response.body.data, false);

  const accessCookie = response.cookies.find(({ name }) => name === "accessToken");
  const refreshCookie = response.cookies.find(({ name }) => name === "refreshToken");
  assert.equal(savedSession.userId, "active-user");
  assert.equal(savedSession.refresh_token, hashToken(refreshCookie.value));
  assert.equal(savedSession.refresh_token === refreshCookie.value, false);
  assert.equal(
    savedSession.expired_at.getTime(),
    jwt.verify(refreshCookie.value, config.refreshTokenSecret).exp * 1000,
  );
  assert.equal(accessCookie.options.httpOnly, true);
  assert.equal(refreshCookie.options.httpOnly, true);
  assert.equal(accessCookie.options.path, refreshCookie.options.path);
  assert.equal(accessCookie.options.sameSite, refreshCookie.options.sameSite);
  assert.ok(accessCookie.options.maxAge > 0);
  assert.ok(refreshCookie.options.maxAge > accessCookie.options.maxAge);
});

test("deleted users receive the same login error as unknown accounts and create no session", async () => {
  let sessionCreated = false;
  const passwordHash = await bcrypt.hash("correct-password", 4);
  prisma.user.findUnique = async () => ({
    id: "deleted-user",
    name: "Deleted User",
    email: "deleted@example.invalid",
    password: "unused-password-hash",
    deleted_at: new Date(),
  });
  prisma.session.create = async () => {
    sessionCreated = true;
  };

  await assert.rejects(
    invokeController(logInUser, {
      body: { email: "deleted@example.invalid", password: "any-password" },
    }),
    (error) =>
      error instanceof ApiError &&
      error.statusCode === 401 &&
      error.message === "Invalid email or password",
  );
  assert.equal(sessionCreated, false);

  prisma.user.findUnique = async () => ({
    id: "active-user",
    name: "Active User",
    email: "active@example.invalid",
    password: passwordHash,
    deleted_at: null,
  });
  await assert.rejects(
    invokeController(logInUser, {
      body: { email: "active@example.invalid", password: "wrong-password" },
    }),
    (error) =>
      error instanceof ApiError &&
      error.statusCode === 401 &&
      error.message === "Invalid email or password",
  );
  assert.equal(sessionCreated, false);

  prisma.user.findUnique = async () => null;
  await assert.rejects(
    invokeController(logInUser, {
      body: { email: "unknown@example.invalid", password: "any-password" },
    }),
    (error) =>
      error instanceof ApiError &&
      error.statusCode === 401 &&
      error.message === "Invalid email or password",
  );
  assert.equal(sessionCreated, false);
});

test("invalid and expired refresh JWTs return 401", async () => {
  await assert.rejects(
    refreshService("not-a-refresh-token"),
    (error) => error instanceof ApiError && error.statusCode === 401,
  );

  const expiredToken = jwt.sign(
    { id: "user-1" },
    config.refreshTokenSecret,
    { expiresIn: -1 },
  );
  await assert.rejects(
    refreshService(expiredToken),
    (error) => error instanceof ApiError && error.statusCode === 401,
  );
});

test("revoked and database-expired refresh sessions are rejected", async () => {
  const token = jwt.sign({ id: "user-1" }, config.refreshTokenSecret);
  let lookup;
  prisma.$transaction = async (operation) =>
    operation({
      session: {
        findFirst: async (args) => {
          lookup = args;
          return null;
        },
      },
      user: { findFirst: async () => null },
    });

  await assert.rejects(
    refreshService(token),
    (error) => error instanceof ApiError && error.statusCode === 401,
  );
  assert.equal(lookup.where.revoked_at, null);
  assert.ok(lookup.where.expired_at.gt instanceof Date);
});

test("refresh rotates the stored session and sets both correctly named cookies", async () => {
  const oldToken = jwt.sign({ id: "refresh-user" }, config.refreshTokenSecret);
  let rotatedSession;
  let updateArgs;
  prisma.$transaction = async (operation) =>
    operation({
      session: {
        findFirst: async ({ where }) => {
          assert.equal(where.refresh_token, hashToken(oldToken));
          return { id: "old-session" };
        },
        updateMany: async (args) => {
          updateArgs = args;
          return { count: 1 };
        },
        create: async ({ data }) => {
          rotatedSession = data;
          return data;
        },
      },
      user: {
        findFirst: async () => ({
          id: "refresh-user",
          email: "refresh@example.invalid",
        }),
      },
    });

  const response = await invokeController(refreshController, {
    cookies: { refreshToken: oldToken },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(
    response.cookies.map(({ name }) => name),
    ["accessToken", "refreshToken"],
  );
  assert.equal(updateArgs.where.id, "old-session");
  assert.equal(updateArgs.data.revoked_at instanceof Date, true);
  const newAccess = response.cookies.find(({ name }) => name === "accessToken");
  const newRefresh = response.cookies.find(({ name }) => name === "refreshToken");
  assert.equal(jwt.verify(newAccess.value, config.accessTokenSecret).id, "refresh-user");
  assert.equal(jwt.verify(newRefresh.value, config.refreshTokenSecret).id, "refresh-user");
  assert.equal(rotatedSession.userId, "refresh-user");
  assert.equal(rotatedSession.refresh_token, hashToken(newRefresh.value));
  assert.equal(
    rotatedSession.expired_at.getTime(),
    jwt.verify(newRefresh.value, config.refreshTokenSecret).exp * 1000,
  );
  assert.equal(newAccess.options.httpOnly, true);
  assert.equal(newRefresh.options.httpOnly, true);
  assert.equal(newAccess.options.sameSite, newRefresh.options.sameSite);
});

test("refresh rejects a deleted user without rotating or creating a session", async () => {
  const token = jwt.sign({ id: "deleted-user" }, config.refreshTokenSecret);
  let sessionChanged = false;
  prisma.$transaction = async (operation) =>
    operation({
      session: {
        findFirst: async () => ({ id: "valid-session" }),
        updateMany: async () => {
          sessionChanged = true;
          return { count: 1 };
        },
        create: async () => {
          sessionChanged = true;
        },
      },
      user: { findFirst: async () => null },
    });

  await assert.rejects(
    refreshService(token),
    (error) => error instanceof ApiError && error.statusCode === 401,
  );
  assert.equal(sessionChanged, false);
});

test("logout revokes the matching session and clears both cookies", async () => {
  let sessionLookup;
  let sessionUpdate;
  prisma.session.findFirst = async (args) => {
    sessionLookup = args;
    return { id: "logout-session" };
  };
  prisma.session.updateMany = async (args) => {
    sessionUpdate = args;
    return { count: 1 };
  };

  const response = await invokeController(logOutUser, {
    user: { id: "authenticated-user" },
    cookies: { refreshToken: "refresh-cookie-value" },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(
    response.clearedCookies.map(({ name }) => name),
    ["accessToken", "refreshToken"],
  );
  assert.equal(sessionLookup.where.userId, "authenticated-user");
  assert.equal(sessionLookup.where.refresh_token, hashToken("refresh-cookie-value"));
  assert.equal(sessionUpdate.where.id, "logout-session");
  assert.equal(sessionUpdate.data.revoked_at instanceof Date, true);
  for (const cookie of response.clearedCookies) {
    assert.equal(cookie.options.path, "/");
    assert.equal(cookie.options.httpOnly, true);
    assert.equal("maxAge" in cookie.options, false);
  }
});

test("logout clears cookies when the refresh cookie is missing", async () => {
  let sessionQueried = false;
  prisma.session.findFirst = async () => {
    sessionQueried = true;
    return null;
  };

  const response = await invokeController(logOutUser, {
    user: { id: "authenticated-user" },
    cookies: {},
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(
    response.clearedCookies.map(({ name }) => name),
    ["accessToken", "refreshToken"],
  );
  assert.equal(sessionQueried, false);
});

test("the refresh endpoint is mounted under the existing user API", () => {
  assert.ok(
    userRoutes.stack.some(
      (layer) => layer.route?.path === "/refresh-token" && layer.route.methods.post,
    ),
  );
});

function invokeController(controller, req) {
  return new Promise((resolve, reject) => {
    const response = {
      statusCode: undefined,
      cookies: [],
      clearedCookies: [],
      body: undefined,
      status(statusCode) {
        this.statusCode = statusCode;
        return this;
      },
      cookie(name, value, options) {
        this.cookies.push({ name, value, options });
        return this;
      },
      clearCookie(name, options) {
        this.clearedCookies.push({ name, options });
        return this;
      },
      json(body) {
        this.body = body;
        resolve(this);
        return this;
      },
    };

    controller(req, response, reject);
  });
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

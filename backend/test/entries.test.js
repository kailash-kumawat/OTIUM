import assert from "node:assert/strict";
import { after, test } from "node:test";
import { ApiError } from "../src/utils/ApiError.js";
import { errorHandler } from "../src/middlewares/error.middleware.js";
import {
  MAX_ENTRY_CONTENT_BYTES,
} from "../src/utils/entryValidation.js";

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
  { verifyJwt },
  { default: entryRoutes },
  { default: app },
  controllers,
] = await Promise.all([
  import("../src/db/index.js"),
  import("../src/middlewares/user.middleware.js"),
  import("../src/routes/entry.routes.js"),
  import("../app.js"),
  import("../src/controllers/entry.controller.js"),
]);

const entryDelegate = prisma.entry;
const originals = {
  create: entryDelegate.create,
  count: entryDelegate.count,
  findMany: entryDelegate.findMany,
  findFirst: entryDelegate.findFirst,
  updateMany: entryDelegate.updateMany,
  transaction: prisma.$transaction,
};

after(() => {
  entryDelegate.create = originals.create;
  entryDelegate.count = originals.count;
  entryDelegate.findMany = originals.findMany;
  entryDelegate.findFirst = originals.findFirst;
  entryDelegate.updateMany = originals.updateMany;
  prisma.$transaction = originals.transaction;
  return prisma.$disconnect();
});

const ENTRY_ID = "11111111-1111-4111-8111-111111111111";
const USER_ID = "22222222-2222-4222-8222-222222222222";
const activeEntry = {
  id: ENTRY_ID,
  content: "A quiet reflection",
  created_at: new Date("2026-11-01T10:00:00.000Z"),
  updated_at: new Date("2026-11-01T10:00:00.000Z"),
};

test("POST creates an entry for the authenticated user without an embedding", async () => {
  let createArgs;
  entryDelegate.create = async (args) => {
    createArgs = args;
    return activeEntry;
  };

  const response = await invokeController(controllers.createEntry, {
    user: { id: USER_ID },
    body: { content: "A quiet reflection" },
  });

  assert.equal(response.statusCode, 201);
  assert.deepEqual(createArgs.data, {
    content: "A quiet reflection",
    userId: USER_ID,
    deleted_at: null,
  });
  assert.equal("embedding" in createArgs.data, false);
  assert.equal(createArgs.select.embedding, undefined);
  assert.equal("embedding" in response.body.data, false);
});

test("POST rejects unexpected request fields, including caller-supplied userId", async () => {
  let createCalled = false;
  entryDelegate.create = async () => {
    createCalled = true;
  };

  await assert.rejects(
    invokeController(controllers.createEntry, {
      user: { id: USER_ID },
      body: { content: "Reflection", userId: "attacker-id" },
    }),
    (error) => error instanceof ApiError && error.statusCode === 400,
  );
  assert.equal(createCalled, false);
});

test("POST rejects missing, empty, whitespace-only, and non-string content", async () => {
  for (const body of [{}, { content: "" }, { content: " \n\t " }, { content: 42 }]) {
    await assert.rejects(
      invokeController(controllers.createEntry, {
        user: { id: USER_ID },
        body,
      }),
      (error) => error instanceof ApiError && error.statusCode === 400,
    );
  }
});

test("POST rejects content above the documented UTF-8 byte limit", async () => {
  await assert.rejects(
    invokeController(controllers.createEntry, {
      user: { id: USER_ID },
      body: { content: "a".repeat(MAX_ENTRY_CONTENT_BYTES + 1) },
    }),
    (error) => error instanceof ApiError && error.statusCode === 413,
  );
});

test("JSON parser errors return safe client error statuses", () => {
  const tooLarge = responseRecorder();
  errorHandler({ type: "entity.too.large", message: "internal parser detail" }, {}, tooLarge, () => {});
  assert.equal(tooLarge.statusCode, 413);
  assert.equal(tooLarge.body.message, "Request body too large");

  const malformed = responseRecorder();
  errorHandler({ type: "entity.parse.failed", message: "internal parser detail" }, {}, malformed, () => {});
  assert.equal(malformed.statusCode, 400);
  assert.equal(malformed.body.message, "Invalid JSON request body");
});

test("GET list scopes to active owner entries and returns bounded-page metadata", async () => {
  let countArgs;
  let listArgs;
  entryDelegate.count = async (args) => {
    countArgs = args;
    return 5;
  };
  entryDelegate.findMany = async (args) => {
    listArgs = args;
    return [activeEntry, { ...activeEntry, id: "33333333-3333-4333-8333-333333333333" }];
  };

  const response = await invokeController(controllers.listEntries, {
    user: { id: USER_ID },
    query: { page: "2", limit: "2" },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(countArgs.where, { userId: USER_ID, deleted_at: null });
  assert.deepEqual(listArgs.where, countArgs.where);
  assert.equal(listArgs.skip, 2);
  assert.equal(listArgs.take, 2);
  assert.deepEqual(listArgs.orderBy, [{ created_at: "desc" }, { id: "desc" }]);
  assert.equal(listArgs.select.embedding, undefined);
  assert.deepEqual(response.body.data.pagination, {
    page: 2,
    limit: 2,
    totalItems: 5,
    totalPages: 3,
    hasNextPage: true,
    hasPreviousPage: true,
  });
  assert.equal("embedding" in response.body.data.entries[0], false);
});

test("GET list rejects invalid pagination and unknown query fields", async () => {
  for (const query of [
    { page: "0" },
    { limit: "101" },
    { page: "not-a-number" },
    { page: "102", limit: "100" },
    { cursor: "unexpected" },
  ]) {
    await assert.rejects(
      invokeController(controllers.listEntries, {
        user: { id: USER_ID },
        query,
      }),
      (error) => error instanceof ApiError && error.statusCode === 400,
    );
  }
});

test("GET detail scopes by entry, owner, and active status", async () => {
  let findArgs;
  entryDelegate.findFirst = async (args) => {
    findArgs = args;
    return activeEntry;
  };

  const response = await invokeController(controllers.getEntry, {
    user: { id: USER_ID },
    params: { id: ENTRY_ID },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(findArgs.where, {
    id: ENTRY_ID,
    userId: USER_ID,
    deleted_at: null,
  });
  assert.equal(findArgs.select.embedding, undefined);
});

test("GET detail returns the same 404 for missing and other-user entries", async () => {
  entryDelegate.findFirst = async () => null;

  await assert.rejects(
    invokeController(controllers.getEntry, {
      user: { id: USER_ID },
      params: { id: ENTRY_ID },
    }),
    (error) =>
      error instanceof ApiError &&
      error.statusCode === 404 &&
      error.message === "Entry not found",
  );
});

test("detail, update, and delete reject malformed UUIDs", async () => {
  for (const controller of [
    controllers.getEntry,
    controllers.updateEntry,
    controllers.deleteEntry,
  ]) {
    await assert.rejects(
      invokeController(controller, {
        user: { id: USER_ID },
        params: { id: "not-a-uuid" },
        body: { content: "Changed" },
      }),
      (error) => error instanceof ApiError && error.statusCode === 400,
    );
  }
});

test("PATCH updates content through Prisma and clears only the unsupported embedding", async () => {
  const updatedEntry = { ...activeEntry, content: "Updated reflection" };
  let calls = 0;
  let updateArgs;
  let rawSql;
  let rawValues;
  prisma.$transaction = async (operation) =>
    operation({
      entry: {
        findFirst: async () => (++calls === 1 ? activeEntry : updatedEntry),
        updateMany: async (args) => {
          updateArgs = args;
          return { count: 1 };
        },
      },
      $executeRaw: async (strings, ...values) => {
        rawSql = strings.join("?");
        rawValues = values;
        return 1;
      },
    });

  const response = await invokeController(controllers.updateEntry, {
    user: { id: USER_ID },
    params: { id: ENTRY_ID },
    body: { content: "Updated reflection" },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(updateArgs.where, {
    id: ENTRY_ID,
    userId: USER_ID,
    deleted_at: null,
  });
  assert.equal(updateArgs.data.content, "Updated reflection");
  assert.ok(updateArgs.data.updated_at instanceof Date);
  assert.equal("created_at" in updateArgs.data, false);
  assert.equal("userId" in updateArgs.data, false);
  assert.match(rawSql, /SET embedding = NULL/);
  assert.deepEqual(rawValues, [ENTRY_ID, USER_ID]);
  assert.equal("embedding" in response.body.data, false);
});

test("PATCH does not invalidate embeddings when content is unchanged", async () => {
  let updateCalled = false;
  let rawCalled = false;
  prisma.$transaction = async (operation) =>
    operation({
      entry: {
        findFirst: async () => activeEntry,
        updateMany: async () => {
          updateCalled = true;
          return { count: 1 };
        },
      },
      $executeRaw: async () => {
        rawCalled = true;
        return 1;
      },
    });

  const response = await invokeController(controllers.updateEntry, {
    user: { id: USER_ID },
    params: { id: ENTRY_ID },
    body: { content: activeEntry.content },
  });

  assert.equal(response.statusCode, 200);
  assert.equal(updateCalled, false);
  assert.equal(rawCalled, false);
});

test("PATCH cannot update another user's or deleted entry", async () => {
  prisma.$transaction = async (operation) =>
    operation({ entry: { findFirst: async () => null } });

  await assert.rejects(
    invokeController(controllers.updateEntry, {
      user: { id: USER_ID },
      params: { id: ENTRY_ID },
      body: { content: "Changed" },
    }),
    (error) => error instanceof ApiError && error.statusCode === 404,
  );
});

test("PATCH rejects extra request fields", async () => {
  await assert.rejects(
    invokeController(controllers.updateEntry, {
      user: { id: USER_ID },
      params: { id: ENTRY_ID },
      body: { content: "Changed", userId: "attacker-id" },
    }),
    (error) => error instanceof ApiError && error.statusCode === 400,
  );
});

test("DELETE soft-deletes only the active entry owned by the requester", async () => {
  let updateArgs;
  entryDelegate.updateMany = async (args) => {
    updateArgs = args;
    return { count: 1 };
  };

  const response = await invokeController(controllers.deleteEntry, {
    user: { id: USER_ID },
    params: { id: ENTRY_ID },
  });

  assert.equal(response.statusCode, 200);
  assert.deepEqual(updateArgs.where, {
    id: ENTRY_ID,
    userId: USER_ID,
    deleted_at: null,
  });
  assert.ok(updateArgs.data.deleted_at instanceof Date);
  assert.equal(updateArgs.data.updated_at, updateArgs.data.deleted_at);
});

test("DELETE returns not found for another user's or already deleted entry", async () => {
  entryDelegate.updateMany = async () => ({ count: 0 });

  await assert.rejects(
    invokeController(controllers.deleteEntry, {
      user: { id: USER_ID },
      params: { id: ENTRY_ID },
    }),
    (error) => error instanceof ApiError && error.statusCode === 404,
  );
});

test("missing credentials are rejected and every Entry route requires verifyJwt", async () => {
  const authError = await invokeMiddleware({
    cookies: {},
    header: () => undefined,
  });
  assert.equal(authError.statusCode, 401);

  for (const layer of entryRoutes.stack) {
    const handlers = layer.route.stack.map((routeLayer) => routeLayer.handle);
    for (let index = 0; index < handlers.length; index += 2) {
      assert.equal(handlers[index], verifyJwt);
    }
  }
});

test("database errors reach the existing error pipeline", async () => {
  const databaseError = new Error("database unavailable");
  entryDelegate.create = async () => {
    throw databaseError;
  };

  await assert.rejects(
    invokeController(controllers.createEntry, {
      user: { id: USER_ID },
      body: { content: "Reflection" },
    }),
    (error) => error === databaseError,
  );
});

test("the Entry router is mounted at the API prefix", () => {
  assert.ok(app.router.stack.some((layer) => layer.handle === entryRoutes));
});

function invokeController(controller, req) {
  return new Promise((resolve, reject) => {
    const response = {
      statusCode: undefined,
      body: undefined,
      status(statusCode) {
        this.statusCode = statusCode;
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

function invokeMiddleware(req) {
  return new Promise((resolve) => {
    verifyJwt(req, {}, (error) => resolve(error));
  });
}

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

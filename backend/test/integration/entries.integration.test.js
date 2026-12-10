import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import app from "../../app.js";
import { prisma } from "../../src/db/index.js";
import { MAX_ENTRY_CONTENT_BYTES } from "../../src/utils/entryValidation.js";
import {
  closeIntegrationResources,
  createIntegrationContext,
  startEphemeralServer,
} from "./helpers.js";

// The runner uses --test-concurrency=1. Every test gets fresh synthetic users;
// the shared context removes only rows owned by those users at suite shutdown.
const context = createIntegrationContext();
let server;
let baseUrl;

before(async () => {
  server = await startEphemeralServer(app);
  baseUrl = server.baseUrl;
});

after(async () => {
  await closeIntegrationResources({ context, server });
});

const authenticatedRequest = (user) =>
  context.authenticatedRequest(user, baseUrl);

const requestJson = (request, path, method, payload) =>
  request(path, {
    method,
    headers: payload === undefined ? undefined : { "Content-Type": "application/json" },
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });

const createEntryThroughApi = async (user, content) => {
  const response = await requestJson(
    authenticatedRequest(user),
    "/api/v1/entries",
    "POST",
    { content },
  );
  const body = await response.json();
  if (response.ok && body.data?.id) context.trackEntry(body.data.id);
  return { response, body };
};

const createStoredEntry = async ({ userId, content, createdAt, deletedAt = null }) => {
  const id = randomUUID();
  await prisma.entry.create({
    data: {
      id,
      userId,
      content,
      created_at: new Date(createdAt),
      deleted_at: deletedAt,
    },
    select: { id: true },
  });
  context.trackEntry(id);
  return id;
};

const readEmbeddingNullState = async (entryId) => {
  const [row] = await prisma.$queryRaw`
    SELECT embedding IS NULL AS is_null
    FROM "Entry"
    WHERE id = ${entryId}
  `;
  assert.ok(row, `Expected Entry ${entryId} to remain in PostgreSQL`);
  return row.is_null;
};

test("POST persists an owned Entry with NULL embedding and a safe response", async () => {
  const user = await context.createSyntheticUser("create");
  const { response, body } = await createEntryThroughApi(user, "A real database reflection");

  assert.equal(response.status, 201);
  assert.equal(body.success, true);
  assert.equal(body.message, "Entry created successfully");
  assert.equal(body.data.content, "A real database reflection");
  assert.equal("userId" in body.data, false);
  assert.equal("embedding" in body.data, false);

  const persisted = await prisma.entry.findUnique({
    where: { id: body.data.id },
    select: { id: true, content: true, userId: true, deleted_at: true },
  });
  assert.deepEqual(persisted, {
    id: body.data.id,
    content: "A real database reflection",
    userId: user.id,
    deleted_at: null,
  });
  assert.equal(await readEmbeddingNullState(body.data.id), true);
});

test("GET list filters ownership and soft-deleted rows, paginates, and orders newest first", async () => {
  const owner = await context.createSyntheticUser("list-owner");
  const otherUser = await context.createSyntheticUser("list-other");
  const older = await createStoredEntry({
    userId: owner.id,
    content: "Older owner entry",
    createdAt: "2026-01-01T10:00:00.000Z",
  });
  const newer = await createStoredEntry({
    userId: owner.id,
    content: "Newer owner entry",
    createdAt: "2026-01-02T10:00:00.000Z",
  });
  const deleted = await createStoredEntry({
    userId: owner.id,
    content: "Deleted owner entry",
    createdAt: "2026-01-04T10:00:00.000Z",
    deletedAt: new Date("2026-01-05T10:00:00.000Z"),
  });
  const foreign = await createStoredEntry({
    userId: otherUser.id,
    content: "Another user's entry",
    createdAt: "2026-01-03T10:00:00.000Z",
  });

  const request = authenticatedRequest(owner);
  const firstResponse = await request("/api/v1/entries?page=1&limit=1");
  const firstBody = await firstResponse.json();
  assert.equal(firstResponse.status, 200);
  assert.deepEqual(firstBody.data.entries.map((entry) => entry.id), [newer]);
  assert.deepEqual(firstBody.data.pagination, {
    page: 1,
    limit: 1,
    totalItems: 2,
    totalPages: 2,
    hasNextPage: true,
    hasPreviousPage: false,
  });

  const secondResponse = await request("/api/v1/entries?page=2&limit=1");
  const secondBody = await secondResponse.json();
  assert.deepEqual(secondBody.data.entries.map((entry) => entry.id), [older]);
  assert.equal(secondBody.data.pagination.hasPreviousPage, true);

  const allIds = [...firstBody.data.entries, ...secondBody.data.entries].map(
    (entry) => entry.id,
  );
  assert.equal(allIds.includes(deleted), false);
  assert.equal(allIds.includes(foreign), false);
});

test("GET detail returns the owner's Entry and identical 404s for foreign or missing IDs", async () => {
  const owner = await context.createSyntheticUser("detail-owner");
  const otherUser = await context.createSyntheticUser("detail-other");
  const ownEntry = await createStoredEntry({
    userId: owner.id,
    content: "Owner-only detail",
    createdAt: "2026-02-01T10:00:00.000Z",
  });
  const foreignEntry = await createStoredEntry({
    userId: otherUser.id,
    content: "Private to another user",
    createdAt: "2026-02-01T11:00:00.000Z",
  });

  const request = authenticatedRequest(owner);
  const ownResponse = await request(`/api/v1/entries/${ownEntry}`);
  const ownBody = await ownResponse.json();
  assert.equal(ownResponse.status, 200);
  assert.equal(ownBody.data.id, ownEntry);
  assert.equal(ownBody.data.content, "Owner-only detail");

  const foreignResponse = await request(`/api/v1/entries/${foreignEntry}`);
  const missingResponse = await request(`/api/v1/entries/${randomUUID()}`);
  const foreignBody = await foreignResponse.json();
  const missingBody = await missingResponse.json();
  assert.equal(foreignResponse.status, 404);
  assert.deepEqual(foreignBody, missingBody);
  assert.equal(foreignBody.message, "Entry not found");
});

test("PATCH persists owner content changes and clears an existing embedding", async () => {
  const owner = await context.createSyntheticUser("update-owner");
  const otherUser = await context.createSyntheticUser("update-other");
  const { response: createResponse, body: createBody } = await createEntryThroughApi(
    owner,
    "Before update",
  );
  assert.equal(createResponse.status, 201);
  const entryId = createBody.data.id;

  const vector = `[1,${Array(1535).fill(0).join(",")}]`;
  const seededRows = await prisma.$executeRaw`
    UPDATE "Entry"
    SET embedding = ${vector}::vector
    WHERE id = ${entryId} AND "userId" = ${owner.id}
  `;
  assert.equal(seededRows, 1);
  assert.equal(await readEmbeddingNullState(entryId), false);

  const updateResponse = await requestJson(
    authenticatedRequest(owner),
    `/api/v1/entries/${entryId}`,
    "PATCH",
    { content: "After update" },
  );
  const updateBody = await updateResponse.json();
  assert.equal(updateResponse.status, 200);
  assert.equal(updateBody.data.content, "After update");

  const persisted = await prisma.entry.findUnique({
    where: { id: entryId },
    select: { content: true, userId: true, updated_at: true },
  });
  assert.equal(persisted.content, "After update");
  assert.equal(persisted.userId, owner.id);
  assert.ok(persisted.updated_at instanceof Date);
  assert.equal(await readEmbeddingNullState(entryId), true);

  const foreignUpdate = await requestJson(
    authenticatedRequest(otherUser),
    `/api/v1/entries/${entryId}`,
    "PATCH",
    { content: "Unauthorized change" },
  );
  assert.equal(foreignUpdate.status, 404);
  assert.equal(
    (await prisma.entry.findUnique({ where: { id: entryId }, select: { content: true } }))
      .content,
    "After update",
  );
});

test("DELETE soft-deletes but preserves the row and excludes it from active APIs", async () => {
  const owner = await context.createSyntheticUser("delete-owner");
  const otherUser = await context.createSyntheticUser("delete-other");
  const { body: ownBody } = await createEntryThroughApi(owner, "Keep row, hide entry");
  const ownId = ownBody.data.id;

  const deleteResponse = await authenticatedRequest(owner)(
    `/api/v1/entries/${ownId}`,
    { method: "DELETE" },
  );
  const deleteBody = await deleteResponse.json();
  assert.equal(deleteResponse.status, 200);
  assert.equal(deleteBody.message, "Entry deleted successfully");
  assert.equal(deleteBody.data.id, ownId);
  assert.equal(typeof deleteBody.data.deleted_at, "string");

  const persisted = await prisma.entry.findUnique({
    where: { id: ownId },
    select: { id: true, deleted_at: true },
  });
  assert.equal(persisted.id, ownId);
  assert.ok(persisted.deleted_at instanceof Date);

  const request = authenticatedRequest(owner);
  assert.equal((await request(`/api/v1/entries/${ownId}`)).status, 404);
  assert.equal(
    (await requestJson(request, `/api/v1/entries/${ownId}`, "PATCH", {
      content: "Cannot edit deleted entry",
    })).status,
    404,
  );
  const activeList = await request("/api/v1/entries");
  const activeListBody = await activeList.json();
  assert.equal(activeListBody.data.entries.some((entry) => entry.id === ownId), false);

  const { body: foreignBody } = await createEntryThroughApi(otherUser, "Other user's row");
  const foreignId = foreignBody.data.id;
  const forbiddenDelete = await authenticatedRequest(owner)(
    `/api/v1/entries/${foreignId}`,
    { method: "DELETE" },
  );
  assert.equal(forbiddenDelete.status, 404);
  const foreignPersisted = await prisma.entry.findUnique({
    where: { id: foreignId },
    select: { deleted_at: true },
  });
  assert.equal(foreignPersisted.deleted_at, null);
});

test("protected Entry routes reject missing or invalid auth and validation rejects bad input", async () => {
  const user = await context.createSyntheticUser("validation");
  const noAuthResponse = await fetch(`${baseUrl}/api/v1/entries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: "No auth" }),
  });
  assert.equal(noAuthResponse.status, 401);

  const invalidAuthResponse = await fetch(`${baseUrl}/api/v1/entries`, {
    headers: { Authorization: "Bearer definitely-not-a-jwt" },
  });
  assert.equal(invalidAuthResponse.status, 401);

  const request = authenticatedRequest(user);
  for (const content of [undefined, null, 42, "", " \n\t "]) {
    const payload = content === undefined ? {} : { content };
    const response = await requestJson(request, "/api/v1/entries", "POST", payload);
    assert.equal(response.status, 400);
  }

  const tooLong = await requestJson(request, "/api/v1/entries", "POST", {
    content: "a".repeat(MAX_ENTRY_CONTENT_BYTES + 1),
  });
  assert.equal(tooLong.status, 413);

  const invalidId = await request("/api/v1/entries/not-a-uuid");
  assert.equal(invalidId.status, 400);
});

// The service's rollback path requires a failure after its content UPDATE but
// during the embedding-clear statement. Inducing that failure would require
// schema/trigger manipulation or brittle connection-state assumptions, so it
// is intentionally not simulated by this integration suite.

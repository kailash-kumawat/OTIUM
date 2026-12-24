import { randomUUID } from "node:crypto";
import emailjs from "@emailjs/nodejs";

// An in-memory Prisma substitute for HTTP lifecycle tests. Never connects to PostgreSQL.
export async function createAuthMemoryFixture() {
  const { prisma } = await import("../../src/db/index.js");
  const users = [];
  const sessions = [];
  const resets = [];
  const emails = [];
  const originals = [];
  const replace = (object, key, value) => {
    originals.push([object, key, object[key]]);
    object[key] = value;
  };
  const matches = (row, where = {}) => Object.entries(where).every(([key, value]) => {
    if (value && typeof value === "object" && "gt" in value) return row[key] > value.gt;
    return row[key] === value;
  });
  const select = (row, fields) => !row || !fields ? row :
    Object.fromEntries(Object.keys(fields).filter((key) => fields[key]).map((key) => [key, row[key]]));
  const find = (rows) => async ({ where, select: fields }) =>
    select(rows.find((row) => matches(row, where)) ?? null, fields);
  const create = (rows, defaults = {}) => async ({ data, select: fields }) => {
    const row = { id: randomUUID(), ...defaults, ...data };
    rows.push(row);
    return select(row, fields);
  };
  const updateMany = (rows) => async ({ where, data }) => {
    const selected = rows.filter((row) => matches(row, where));
    selected.forEach((row) => Object.assign(row, data));
    return { count: selected.length };
  };
  replace(prisma.user, "findFirst", find(users));
  replace(prisma.user, "findUnique", find(users));
  replace(prisma.user, "create", create(users, { deleted_at: null }));
  replace(prisma.user, "update", async ({ where, data }) => {
    const row = users.find((user) => matches(user, where));
    return Object.assign(row, data);
  });
  replace(prisma.consent, "createMany", async ({ data }) => ({ count: data.length }));
  replace(prisma.session, "create", create(sessions, { revoked_at: null }));
  replace(prisma.session, "findFirst", find(sessions));
  replace(prisma.session, "updateMany", updateMany(sessions));
  replace(prisma.passwordReset, "create", create(resets, { used_at: null }));
  replace(prisma.passwordReset, "findFirst", find(resets));
  replace(prisma.passwordReset, "updateMany", updateMany(resets));
  replace(prisma, "$transaction", async (operation) => operation(prisma));
  replace(emailjs, "send", async (_service, _template, params) => { emails.push(params); });

  return {
    emails, users, sessions, resets,
    restore() {
      for (const [object, key, value] of originals.reverse()) object[key] = value;
    },
  };
}

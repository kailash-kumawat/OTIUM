import { randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { config } from "../../src/config/env.config.js";
import { prisma } from "../../src/db/index.js";

const whereTracked = (ids, userIds) => {
  const clauses = [];
  if (ids.size > 0) clauses.push({ id: { in: [...ids] } });
  if (userIds.size > 0) clauses.push({ userId: { in: [...userIds] } });
  return clauses.length === 1 ? clauses[0] : { OR: clauses };
};

export const createIntegrationContext = () => {
  const tracked = {
    users: new Set(),
    entries: new Set(),
    themes: new Set(),
    insights: new Set(),
    sessions: new Set(),
    consents: new Set(),
    passwordResets: new Set(),
  };

  return {
    tracked,
    trackEntry(id) {
      tracked.entries.add(id);
      return id;
    },
    trackTheme(id) {
      tracked.themes.add(id);
      return id;
    },
    trackInsight(id) {
      tracked.insights.add(id);
      return id;
    },
    trackSession(id) {
      tracked.sessions.add(id);
      return id;
    },
    trackConsent(id) {
      tracked.consents.add(id);
      return id;
    },
    trackPasswordReset(id) {
      tracked.passwordResets.add(id);
      return id;
    },
    async createSyntheticUser(label = "user") {
      const id = randomUUID();
      const unique = `${Date.now()}-${randomBytes(8).toString("hex")}`;
      const user = await prisma.user.create({
        data: {
          id,
          name: `OTIUM integration ${label}`,
          email: `otium-integration-${unique}@example.invalid`,
          password: await bcrypt.hash(randomBytes(32).toString("hex"), 4),
        },
        select: { id: true, name: true, email: true },
      });
      tracked.users.add(user.id);
      return user;
    },
    createAccessToken(user) {
      return jwt.sign({ id: user.id }, config.accessTokenSecret, {
        expiresIn: config.accessTokenExpiry,
      });
    },
    authenticatedRequest(user, baseUrl) {
      const token = this.createAccessToken(user);
      return (path, options = {}) => {
        const headers = new Headers(options.headers);
        headers.set("Authorization", `Bearer ${token}`);
        return fetch(new URL(path, baseUrl), { ...options, headers });
      };
    },
    async cleanup() {
      const userIds = tracked.users;
      const deleteByOwnerOrId = async (delegate, ids) => {
        if (ids.size === 0 && userIds.size === 0) return;
        await delegate.deleteMany({ where: whereTracked(ids, userIds) });
      };

      if (userIds.size === 0 && Object.values(tracked).every((set) => set.size === 0)) {
        return;
      }

      await prisma.$transaction(async (tx) => {
        // Remove references before their parents. All predicates are limited to
        // this test context's explicit IDs and freshly-created synthetic users.
        await deleteByOwnerOrId(tx.insight, tracked.insights);
        await deleteByOwnerOrId(tx.passwordReset, tracked.passwordResets);
        await deleteByOwnerOrId(tx.session, tracked.sessions);
        await deleteByOwnerOrId(tx.consent, tracked.consents);
        await deleteByOwnerOrId(tx.entry, tracked.entries);
        await deleteByOwnerOrId(tx.theme, tracked.themes);
        if (userIds.size > 0) {
          await tx.user.deleteMany({ where: { id: { in: [...userIds] } } });
        }
      });
      userIds.clear();
      for (const key of Object.keys(tracked)) tracked[key].clear();
    },
  };
};

export const startEphemeralServer = async (app) => {
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  const address = server.address();
  if (!address || typeof address === "string") {
    await new Promise((resolve) => server.close(resolve));
    throw new Error("Could not determine the ephemeral test server address.");
  }

  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  };
};

export const closeIntegrationResources = async ({ context, server }) => {
  try {
    await server?.close();
  } finally {
    try {
      await context?.cleanup();
    } finally {
      await prisma.$disconnect();
    }
  }
};

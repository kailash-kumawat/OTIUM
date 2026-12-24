import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { createAuthMemoryFixture } from "./fixtures/authMemory.js";

const fixture = await createAuthMemoryFixture();
const { default: app } = await import("../app.js");
const { config } = await import("../src/config/env.config.js");
const { prisma } = await import("../src/db/index.js");
let server;
let base;
const cookies = new Map();
const credentials = { name: "Test User", email: "lifecycle@example.invalid", password: "test-password" };

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}/api/v1/users`;
});
after(async () => {
  await new Promise((resolve) => server.close(resolve));
  fixture.restore();
  await prisma.$disconnect();
});

async function request(path, method = "POST", body, origin = config.corsOrigin) {
  const headers = { Origin: origin };
  if (body) headers["Content-Type"] = "application/json";
  if (cookies.size) headers.Cookie = [...cookies].map(([key, value]) => `${key}=${value}`).join("; ");
  const response = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  for (const cookie of response.headers.getSetCookie()) {
    const [pair] = cookie.split(";");
    const separator = pair.indexOf("=");
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (!value || /max-age=0/i.test(cookie)) cookies.delete(name);
    else cookies.set(name, value);
  }
  return { status: response.status, body: await response.json(), setCookies: response.headers.getSetCookie() };
}

test("HTTP authentication lifecycle with mocked persistence", async () => {
  assert.equal((await request("/profile", "GET")).status, 401);
  assert.equal((await request("/register", "POST", credentials)).status, 201);
  assert.equal((await request("/register", "POST", credentials)).status, 409);
  assert.equal((await request("/login", "POST", { ...credentials, password: "wrong-password" })).status, 401);
  const login = await request("/login", "POST", credentials);
  assert.equal(login.status, 200);
  assert.equal("password" in login.body.data, false);
  assert.ok(login.setCookies.every((cookie) => /HttpOnly/i.test(cookie)));
  assert.equal((await request("/profile", "GET")).status, 200);
  const noOrigin = await fetch(base + "/logout", {
    method: "POST",
    headers: { Cookie: [...cookies].map(([key, value]) => `${key}=${value}`).join("; ") },
  });
  assert.equal(noOrigin.status, 403);

  const oldRefresh = cookies.get("refreshToken");
  assert.equal((await request("/refresh-token")).status, 200);
  assert.notEqual(cookies.get("refreshToken"), oldRefresh);
  const currentRefresh = cookies.get("refreshToken");
  cookies.set("refreshToken", oldRefresh);
  assert.equal((await request("/refresh-token")).status, 401);
  cookies.set("refreshToken", currentRefresh);
  assert.equal((await request("/logout", "POST", undefined, "https://untrusted.invalid")).status, 403);
  assert.equal((await request("/logout")).status, 200);
  assert.equal(cookies.size, 0);
  assert.equal((await request("/profile", "GET")).status, 401);

  const known = await request("/reset", "POST", { email: credentials.email });
  const unknown = await request("/reset", "POST", { email: "unknown@example.invalid" });
  assert.equal(known.body.message, unknown.body.message);
  const link = new URL(fixture.emails[0].reset_password_link);
  assert.equal(link.pathname, "/reset-password");
  const reset = { token: link.searchParams.get("token"), email: link.searchParams.get("email"), newPassword: "new-test-password" };
  assert.equal((await request("/login", "POST", credentials)).status, 200);
  const beforeReset = cookies.get("refreshToken");
  assert.equal((await request("/reset-password", "PUT", { ...reset, token: "bad" })).status, 400);
  assert.equal((await request("/reset-password", "PUT", reset)).status, 200);
  assert.equal(cookies.size, 0);
  cookies.set("refreshToken", beforeReset);
  assert.equal((await request("/refresh-token")).status, 401);
  cookies.clear();
  assert.equal((await request("/reset-password", "PUT", reset)).status, 400);
  assert.equal((await request("/login", "POST", credentials)).status, 401);
  assert.equal((await request("/login", "POST", { ...credentials, password: reset.newPassword })).status, 200);
});

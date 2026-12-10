import assert from "node:assert/strict";
import { test } from "node:test";

test("integration preflight is bound to the dedicated loopback database", () => {
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(decodeURIComponent(url.pathname.slice(1)), "otium_test");
  assert.ok(["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
});

import assert from "node:assert/strict";
import test from "node:test";
import { AxiosError } from "axios";
import { api } from "../src/services/api.js";
import { endSession, restoreSession } from "../src/services/authService.js";

const response = (config, data, status = 200) => ({ config, data, status, headers: {}, statusText: "" });
const unauthorized = (config) => new AxiosError(
  "Unauthorized", "ERR_BAD_REQUEST", config, {}, response(config, { message: "Session expired" }, 401),
);
const envelope = (data) => ({ success: true, message: "OK", data });

test("session restoration shares one refresh and signs out after expiry", async (t) => {
  const original = api.defaults.adapter;
  t.after(() => { api.defaults.adapter = original; });
  const calls = [];
  let refreshed = false;
  api.defaults.adapter = async (config) => {
    calls.push(config.url);
    if (config.url === "/users/refresh-token") {
      refreshed = true;
      return response(config, envelope({}));
    }
    if (!refreshed) throw unauthorized(config);
    return response(config, envelope({ name: "Test" }));
  };
  const [first, second] = await Promise.all([restoreSession(), restoreSession()]);
  assert.deepEqual(first, { name: "Test" });
  assert.deepEqual(second, first);
  assert.deepEqual(calls, ["/users/profile", "/users/refresh-token", "/users/profile"]);

  api.defaults.adapter = async (config) => { throw unauthorized(config); };
  assert.equal(await restoreSession(), null);
  await endSession();

  api.defaults.adapter = async (config) => {
    throw new AxiosError("Network Error", "ERR_NETWORK", config, {});
  };
  await assert.rejects(restoreSession(), /could not be reached/);
  await assert.rejects(endSession(), /could not be reached/);
});

import assert from "node:assert/strict";
import test from "node:test";
import { AxiosError } from "axios";
import { api } from "../src/services/api.js";
import {
  login,
  logout,
  refreshSession,
  register,
  requestPasswordReset,
  resetPassword,
} from "../src/services/authService.js";

const response = (config, data, status = 200) => ({
  config,
  data,
  status,
  statusText: "",
  headers: {},
});

test("authentication uses the shared credentialed client and handles responses", async (t) => {
  const originalAdapter = api.defaults.adapter;
  t.after(() => { api.defaults.adapter = originalAdapter; });
  const requests = [];
  api.defaults.adapter = async (config) => {
    requests.push(config);
    return response(config, { success: true, message: "OK", data: {} });
  };

  const credentials = { email: "test@example.invalid", password: "test-password" };
  assert.equal((await register({ name: "Test", ...credentials })).message, "OK");
  await login(credentials);
  await requestPasswordReset(credentials.email);
  await resetPassword({ token: "test-token", email: credentials.email, newPassword: "new-password" });
  await refreshSession();
  await logout();

  assert.deepEqual(requests.map(({ method, url }) => [method, url]), [
    ["post", "/users/register"],
    ["post", "/users/login"],
    ["post", "/users/reset"],
    ["put", "/users/reset-password"],
    ["post", "/users/refresh-token"],
    ["post", "/users/logout"],
  ]);
  assert.ok(requests.every((request) => request.withCredentials === true));
  assert.deepEqual(JSON.parse(requests[1].data), credentials);
  assert.deepEqual(JSON.parse(requests[2].data), { email: credentials.email });

  api.defaults.adapter = async (config) => {
    throw new AxiosError("Request failed", "ERR_BAD_REQUEST", config, {}, response(config, { message: "Invalid email or password" }, 401));
  };
  await assert.rejects(login(credentials), /Invalid email or password/);

  api.defaults.adapter = async (config) => {
    throw new AxiosError("Network Error", "ERR_NETWORK", config, {});
  };
  await assert.rejects(login(credentials), /could not be reached/);

  api.defaults.adapter = async (config) => {
    throw new AxiosError("Server error", "ERR_BAD_RESPONSE", config, {}, response(config, null, 500));
  };
  await assert.rejects(login(credentials), /trouble responding/);

  api.defaults.adapter = async (config) => response(config, "<html>Unexpected</html>");
  await assert.rejects(login(credentials), /unexpected response/);
});

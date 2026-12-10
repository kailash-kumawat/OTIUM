import assert from "node:assert/strict";
import { test } from "node:test";
import { configureIntegrationDatabase } from "./integrationDatabaseConfig.js";

test("integration database configuration requires the dedicated variable", () => {
  const env = { DATABASE_URL: "postgresql://localhost/MORA" };
  assert.throws(
    () => configureIntegrationDatabase(env),
    (error) => error.message.includes("OTIUM_TEST_DATABASE_URL is required"),
  );
  assert.equal(env.DATABASE_URL, "postgresql://localhost/MORA");
});

test("integration database configuration accepts only the named loopback database", () => {
  for (const url of [
    "postgresql://user:secret@localhost:5432/MORA",
    "postgresql://user:secret@db.example.test:5432/otium_test",
    "postgresql://user:secret@localhost:5432/other_test",
    "postgresql://user:secret@localhost:5432/otium_test?host=remote.example",
    "postgresql://user:secret@localhost:5432/otium_test?hostaddr=203.0.113.12",
    "postgresql://user:secret@localhost:5432/otium_test?dbname=MORA",
    "postgresql://user:secret@localhost:5432/otium_test?service=remote",
    "mysql://user:secret@localhost:5432/otium_test",
    "not a url containing secret",
  ]) {
    const env = { OTIUM_TEST_DATABASE_URL: url, DATABASE_URL: "unchanged" };
    assert.throws(() => configureIntegrationDatabase(env));
    assert.equal(env.DATABASE_URL, "unchanged");
  }
});

test("integration configuration never puts a rejected URL in its error", () => {
  const secretUrl = "postgresql://private-user:private-password@remote.example/otium_test";
  const env = { OTIUM_TEST_DATABASE_URL: secretUrl };

  assert.throws(
    () => configureIntegrationDatabase(env),
    (error) =>
      !error.message.includes("private-user") &&
      !error.message.includes("private-password") &&
      !error.message.includes(secretUrl),
  );
});

test("accepted URL replaces DATABASE_URL only after validation", () => {
  const url = "postgresql://synthetic:synthetic@[::1]:5432/otium_test";
  const env = { OTIUM_TEST_DATABASE_URL: url, DATABASE_URL: "old-value" };

  assert.deepEqual(configureIntegrationDatabase(env), {
    databaseName: "otium_test",
    hostname: "::1",
  });
  assert.equal(env.DATABASE_URL, url);
});

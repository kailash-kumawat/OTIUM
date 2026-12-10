import { readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { configureIntegrationDatabase } from "../integrationDatabaseConfig.js";

try {
  configureIntegrationDatabase();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const integrationDirectory = new URL("./", import.meta.url);
const integrationTestFiles = (await readdir(integrationDirectory))
  .filter((file) => file.endsWith(".integration.test.js"))
  .sort()
  .map((file) => `./test/integration/${file}`);

if (integrationTestFiles.length === 0) {
  console.error("No PostgreSQL integration test files are present.");
  process.exit(2);
}

const backendDirectory = fileURLToPath(new URL("../../", import.meta.url));
const result = spawnSync(
  process.execPath,
  [
    "--import",
    "./test/integration/preload.js",
    "--test",
    "--test-concurrency=1",
    ...integrationTestFiles,
  ],
  { stdio: "inherit", env: process.env, cwd: backendDirectory },
);

if (result.error) {
  console.error("Could not start the Node.js integration test runner.");
  process.exit(1);
}
process.exit(result.status ?? 1);

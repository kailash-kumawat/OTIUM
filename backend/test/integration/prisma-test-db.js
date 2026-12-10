import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { configureIntegrationDatabase } from "../integrationDatabaseConfig.js";

try {
  configureIntegrationDatabase();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const [command, action] = process.argv.slice(2);
const supported =
  command === "migrate" && (action === "deploy" || action === "status");

if (!supported) {
  console.error("Allowed commands are: migrate deploy, migrate status.");
  process.exit(2);
}

const prismaCli = fileURLToPath(
  new URL("../../node_modules/prisma/build/index.js", import.meta.url),
);
const result = spawnSync(
  process.execPath,
  [prismaCli, command, action],
  { stdio: "inherit", env: process.env },
);

if (result.error) {
  console.error("Could not start the local Prisma CLI.");
  process.exit(1);
}
process.exit(result.status ?? 1);

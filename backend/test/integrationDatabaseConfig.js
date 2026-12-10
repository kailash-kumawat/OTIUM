const TEST_DATABASE_NAME = "otium_test";
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);
const DESTINATION_OVERRIDE_PARAMETERS = new Set([
  "host",
  "hostaddr",
  "service",
  "dbname",
  "database",
]);

const safeConfigurationError = (reason) =>
  new Error(`Unsafe integration test database configuration: ${reason}`);

/**
 * Validates the dedicated test URL without consulting DATABASE_URL or loading
 * dotenv. Call this before importing Prisma or any module that initializes it.
 */
export const configureIntegrationDatabase = (env = process.env) => {
  const dedicatedUrl = env.OTIUM_TEST_DATABASE_URL;

  if (typeof dedicatedUrl !== "string" || dedicatedUrl.trim() === "") {
    throw safeConfigurationError("OTIUM_TEST_DATABASE_URL is required.");
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(dedicatedUrl);
  } catch {
    throw safeConfigurationError("OTIUM_TEST_DATABASE_URL must be a valid URL.");
  }

  if (parsedUrl.protocol !== "postgres:" && parsedUrl.protocol !== "postgresql:") {
    throw safeConfigurationError("OTIUM_TEST_DATABASE_URL must use PostgreSQL.");
  }

  const hostname = parsedUrl.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!LOOPBACK_HOSTS.has(hostname)) {
    throw safeConfigurationError("the database host must be localhost or a loopback IP.");
  }

  if ([...parsedUrl.searchParams.keys()].some((key) =>
    DESTINATION_OVERRIDE_PARAMETERS.has(key.toLowerCase()),
  )) {
    throw safeConfigurationError("connection options cannot override the validated database target.");
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(parsedUrl.pathname.slice(1));
  } catch {
    throw safeConfigurationError("the database name is malformed.");
  }

  if (databaseName !== TEST_DATABASE_NAME) {
    throw safeConfigurationError(`the database name must be exactly ${TEST_DATABASE_NAME}.`);
  }

  // Assign only after every safety check passed. Never fall back to DATABASE_URL.
  env.DATABASE_URL = dedicatedUrl;
  return { databaseName: TEST_DATABASE_NAME, hostname };
};

export { TEST_DATABASE_NAME };

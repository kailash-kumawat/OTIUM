import { configureIntegrationDatabase } from "../integrationDatabaseConfig.js";

try {
  configureIntegrationDatabase();
} catch (error) {
  // The validator emits safe messages and never includes the supplied URL.
  console.error(error.message);
  process.exit(1);
}

// Runtime config requires these variables. Integration tests must not inherit
// application secrets or contact external services.
process.env.CORS_ORIGIN = "http://127.0.0.1:5173";
process.env.ACCESS_TOKEN_SECRET = "otium-integration-access-secret";
process.env.ACCESS_TOKEN_EXPIRY = "15m";
process.env.REFRESH_TOKEN_SECRET = "otium-integration-refresh-secret";
process.env.REFRESH_TOKEN_EXPIRY = "7d";
process.env.NODE_ENV = "test";
process.env.EMAILJS_SERVICE_ID = "otium-integration-service";
process.env.EMAILJS_TEMPLATE_ID = "otium-integration-template";
process.env.EMAILJS_PUBLIC_KEY = "otium-integration-public";
process.env.EMAILJS_PRIVATE_KEY = "otium-integration-private";
process.env.TERMS_VERSION = "otium-integration-terms";
process.env.PRIVACY_VERSION = "otium-integration-privacy";

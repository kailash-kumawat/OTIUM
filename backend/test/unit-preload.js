// Unit tests mock Prisma delegates. Give them a synthetic URL unconditionally
// so an inherited developer DATABASE_URL can never point these tests at MORA.
process.env.DATABASE_URL =
  "postgresql://unit:unit@127.0.0.1:5432/otium_unit_mocked";
process.env.CORS_ORIGIN = "http://127.0.0.1:5173";
process.env.FRONTEND_URL = "http://127.0.0.1:5173";
process.env.ACCESS_TOKEN_SECRET = "otium-unit-access-secret";
process.env.ACCESS_TOKEN_EXPIRY = "15m";
process.env.REFRESH_TOKEN_SECRET = "otium-unit-refresh-secret";
process.env.REFRESH_TOKEN_EXPIRY = "7d";
process.env.NODE_ENV = "test";
process.env.EMAILJS_SERVICE_ID = "otium-unit-service";
process.env.EMAILJS_TEMPLATE_ID = "otium-unit-template";
process.env.EMAILJS_PUBLIC_KEY = "otium-unit-public";
process.env.EMAILJS_PRIVATE_KEY = "otium-unit-private";
process.env.TERMS_VERSION = "otium-unit-terms";
process.env.PRIVACY_VERSION = "otium-unit-privacy";

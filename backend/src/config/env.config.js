import dotenv from "dotenv";

dotenv.config();

const requiredEnv = [
  "DATABASE_URL",
  "CORS_ORIGIN",
  "ACCESS_TOKEN_SECRET",
  "ACCESS_TOKEN_EXPIRY",
  "REFRESH_TOKEN_SECRET",
  "REFRESH_TOKEN_EXPIRY",
  "NODE_ENV",
  "EMAILJS_SERVICE_ID",
  "EMAILJS_TEMPLATE_ID",
  "EMAILJS_PUBLIC_KEY",
  "EMAILJS_PRIVATE_KEY",
  "TERMS_VERSION",
  "PRIVACY_VERSION",
];

for (const env of requiredEnv) {
  if (!process.env[env]) {
    throw new Error(`Missing required environment variable: ${env}`);
  }
}

const frontendUrl = process.env.FRONTEND_URL || process.env.CORS_ORIGIN;
let parsedFrontendUrl;
try {
  parsedFrontendUrl = new URL(frontendUrl);
} catch {
  throw new Error("FRONTEND_URL or CORS_ORIGIN must be a valid frontend URL");
}
if (!["http:", "https:"].includes(parsedFrontendUrl.protocol) ||
    parsedFrontendUrl.username || parsedFrontendUrl.password ||
    (process.env.NODE_ENV === "production" && parsedFrontendUrl.protocol !== "https:")) {
  throw new Error("Frontend URL must use HTTP or HTTPS, and HTTPS in production");
}

export const config = {
  port: process.env.PORT || 8000,
  dbUrl: process.env.DATABASE_URL,
  corsOrigin: process.env.CORS_ORIGIN,
  frontendUrl: parsedFrontendUrl.origin,

  accessTokenSecret: process.env.ACCESS_TOKEN_SECRET,
  accessTokenExpiry: process.env.ACCESS_TOKEN_EXPIRY || "15m",

  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
  refreshTokenExpiry: process.env.REFRESH_TOKEN_EXPIRY || "7d",

  nodeEnv: process.env.NODE_ENV,

  emailjsServiceId: process.env.EMAILJS_SERVICE_ID,
  emailjsTemplateId: process.env.EMAILJS_TEMPLATE_ID,
  emailjsPublicKey: process.env.EMAILJS_PUBLIC_KEY,
  emailjsPrivateKey: process.env.EMAILJS_PRIVATE_KEY,

  termsVersion: process.env.TERMS_VERSION,
  privacyVersion: process.env.PRIVACY_VERSION,
};
// process.env.

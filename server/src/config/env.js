const path = require("path");

require("dotenv").config({ path: path.join(__dirname, "..", "..", ".env") });

const config = {
  env: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  mongoUri: process.env.MONGODB_URI || "",
  dbName: process.env.DB_NAME || "sahulat",
  jwtSecret: process.env.JWT_SECRET || "dev-only-insecure-secret-change-me",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  adminInviteCode: process.env.ADMIN_INVITE_CODE || "SAHULAT-ADMIN-2026",
  initialWalletBalance: Number(process.env.INITIAL_WALLET_BALANCE || 25000),
  uploadDir: process.env.UPLOAD_DIR || "uploads",
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 5),
  autoSeed: process.env.AUTO_SEED !== "false",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
  seed: {
    customerEmail: process.env.SEED_CUSTOMER_EMAIL || "customer@sahulat.pk",
    customerPassword: process.env.SEED_CUSTOMER_PASSWORD || "Customer@123",
    providerEmail: process.env.SEED_PROVIDER_EMAIL || "provider@sahulat.pk",
    providerPassword: process.env.SEED_PROVIDER_PASSWORD || "Provider@123",
    adminEmail: process.env.SEED_ADMIN_EMAIL || "admin@sahulat.pk",
    adminPassword: process.env.SEED_ADMIN_PASSWORD || "Admin@123",
  },
};

if (config.env === "production" && config.jwtSecret === "dev-only-insecure-secret-change-me") {
  throw new Error("JWT_SECRET must be set in production");
}

module.exports = config;

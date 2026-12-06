const app = require("./app");
const config = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const User = require("./models/User");
const { seedDatabase } = require("./seed/seed");

async function start() {
  await connectDB();

  if (config.autoSeed) {
    const count = await User.estimatedDocumentCount();
    if (count === 0) {
      console.log("[seed] empty database detected -> seeding demo data");
      await seedDatabase({ reset: false });
    }
  }

  const server = app.listen(config.port, () => {
    console.log(`[api] Sahulat API listening on http://localhost:${config.port}`);
    console.log(`[api] health check: http://localhost:${config.port}/api/health`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[api] ${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((err) => {
  console.error("[api] failed to start:", err);
  process.exit(1);
});

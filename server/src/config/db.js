const mongoose = require("mongoose");
const config = require("./env");

let memoryServer = null;

async function connectDB() {
  mongoose.set("strictQuery", true);

  let uri = config.mongoUri;

  if (!uri) {
    if (config.env === "production") {
      throw new Error("MONGODB_URI is required in production");
    }
    // Dev/demo convenience: spin up an in-memory MongoDB so the app runs
    // anywhere without a local mongod. Data is re-seeded on every boot.
    const { MongoMemoryServer } = require("mongodb-memory-server");
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log("[db] MONGODB_URI not set -> started in-memory MongoDB (dev only)");
  }

  await mongoose.connect(uri, { dbName: config.dbName });
  console.log(`[db] connected to MongoDB database "${mongoose.connection.name}"`);

  mongoose.connection.on("error", (err) => {
    console.error("[db] connection error:", err.message);
  });

  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.connection.close();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");

const config = require("./config/env");
const routes = require("./routes");
const { uploadRoot } = require("./middleware/upload");
const { notFound, errorHandler } = require("./middleware/error");

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

const allowedOrigins = config.clientOrigin
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, true); // permissive in demo; tighten for production
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

if (config.env !== "test") {
  app.use(morgan("dev"));
}

app.use("/uploads", express.static(uploadRoot, { maxAge: "1d" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/auth", authLimiter);

app.get("/", (_req, res) => {
  res.json({ name: "Sahulat API", version: "1.0.0", health: "/api/health" });
});

app.use("/api", routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

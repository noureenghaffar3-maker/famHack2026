const express = require("express");

const router = express.Router();

router.use("/auth", require("./authRoutes"));
router.use("/services", require("./serviceRoutes"));
router.use("/providers", require("./providerRoutes"));
router.use("/bookings", require("./bookingRoutes"));
router.use("/notifications", require("./notificationRoutes"));
router.use("/reviews", require("./reviewRoutes"));
router.use("/availability", require("./availabilityRoutes"));
router.use("/admin", require("./adminRoutes"));
router.use("/track", require("./trackingRoutes"));
// wallet + payments + public receipts
router.use("/", require("./walletRoutes"));

router.get("/health", (_req, res) => res.json({ status: "ok", service: "sahulat-api" }));

module.exports = router;

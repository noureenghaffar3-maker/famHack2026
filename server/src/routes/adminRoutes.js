const express = require("express");
const { stats, exportBookingsCsv, exportBookingsPdf } = require("../controllers/adminController");
const { listBookings } = require("../controllers/bookingController");
const {
  listApplications,
  verifyProvider,
} = require("../controllers/providerController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/stats", stats);
router.get("/bookings", listBookings);
router.get("/reports/bookings.csv", exportBookingsCsv);
router.get("/reports/bookings.pdf", exportBookingsPdf);
router.get("/providers", listApplications);
router.patch("/providers/:id/verify", verifyProvider);

module.exports = router;

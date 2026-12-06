const express = require("express");
const {
  createBooking,
  listBookings,
  getBooking,
  history,
  updateStatus,
  cancelBooking,
} = require("../controllers/bookingController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.use(protect);

router.post("/", authorize("customer"), createBooking);
router.get("/", listBookings);
router.get("/:id", getBooking);
router.get("/:id/history", history);
router.patch("/:id/status", authorize("provider", "admin"), updateStatus);
router.post("/:id/cancel", cancelBooking);

module.exports = router;

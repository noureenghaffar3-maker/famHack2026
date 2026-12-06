const express = require("express");
const {
  addSlots,
  removeSlot,
} = require("../controllers/availabilityController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, authorize("provider"), addSlots);
router.delete("/:id", protect, authorize("provider"), removeSlot);

module.exports = router;

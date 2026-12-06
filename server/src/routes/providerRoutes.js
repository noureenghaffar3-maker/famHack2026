const express = require("express");
const {
  apply,
  myProfile,
  listProviders,
  getProvider,
} = require("../controllers/providerController");
const { listProviderReviews } = require("../controllers/reviewController");
const { listAvailability } = require("../controllers/availabilityController");
const { protect, authorize } = require("../middleware/auth");
const { upload } = require("../middleware/upload");

const router = express.Router();

router.get("/", listProviders);
router.get("/me", protect, authorize("provider"), myProfile);
router.post(
  "/apply",
  protect,
  authorize("provider"),
  upload.array("documents", 5),
  apply
);
router.get("/:id", getProvider);
router.get("/:providerId/reviews", listProviderReviews);
router.get("/:providerId/availability", listAvailability);

module.exports = router;

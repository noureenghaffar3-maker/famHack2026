const express = require("express");
const { trackBooking } = require("../controllers/trackingController");

const router = express.Router();

router.get("/:trackingNumber", trackBooking);

module.exports = router;

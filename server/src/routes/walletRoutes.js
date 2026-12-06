const express = require("express");
const {
  getWallet,
  topUp,
  pay,
  getReceipt,
  getPublicReceipt,
} = require("../controllers/paymentController");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/wallet", protect, getWallet);
router.post("/wallet/topup", protect, topUp);
router.post("/payments/pay", protect, authorize("customer"), pay);
router.get("/payments/:id/receipt", protect, getReceipt);
router.get("/receipts/public/:receiptNumber", getPublicReceipt);

module.exports = router;

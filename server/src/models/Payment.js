const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      unique: true,
    },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    amount: { type: Number, required: true, min: 0 },
    method: {
      type: String,
      enum: ["Wallet", "Card", "JazzCash", "Easypaisa", "Raast", "Cash on Service"],
      default: "Wallet",
    },
    status: { type: String, enum: ["success", "refunded"], default: "success" },
    flagged: { type: Boolean, default: false },
    idempotencyKey: { type: String, required: true },
    receiptNumber: { type: String, required: true, unique: true },
    paidAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Idempotency: the same customer cannot be charged twice for one key, and a
// booking can only be paid once (unique booking index above).
paymentSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });

module.exports = mongoose.model("Payment", paymentSchema);

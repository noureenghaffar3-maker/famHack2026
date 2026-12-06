const mongoose = require("mongoose");
const { BOOKING_STATUSES } = require("../utils/constants");

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: BOOKING_STATUSES, required: true },
    at: { type: Date, default: Date.now },
    by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    byRole: { type: String, default: "system" },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: { type: String, required: true, unique: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: "Provider", required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: "Service", required: true },
    category: { type: String, required: true, index: true },
    serviceName: { type: String, required: true },
    area: { type: String, required: true, index: true },
    address: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 500 },
    scheduledFor: { type: Date, required: true },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "Requested",
      index: true,
    },
    // Append-only audit trail; the API never edits or removes entries.
    statusHistory: { type: [historySchema], default: [] },
    quotedPrice: { type: Number, required: true, min: 0 },
    finalPrice: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refunded"],
      default: "unpaid",
      index: true,
    },
    channel: {
      type: String,
      enum: ["App", "Web", "AI Assistant"],
      default: "Web",
    },
  },
  { timestamps: true }
);

bookingSchema.index({ createdAt: -1 });
bookingSchema.index({ provider: 1, status: 1 });
bookingSchema.index({ customer: 1, createdAt: -1 });

module.exports = mongoose.model("Booking", bookingSchema);

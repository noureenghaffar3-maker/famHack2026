const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
  {
    provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    providerProfile: { type: mongoose.Schema.Types.ObjectId, ref: "Provider", required: true },
    // Stored as YYYY-MM-DD and HH:mm strings for simple, timezone-safe matching.
    date: { type: String, required: true },
    slot: { type: String, required: true },
    isBooked: { type: Boolean, default: false },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
  },
  { timestamps: true }
);

availabilitySchema.index({ provider: 1, date: 1, slot: 1 }, { unique: true });
availabilitySchema.index({ provider: 1, date: 1 });

module.exports = mongoose.model("Availability", availabilitySchema);

const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    filename: { type: String, required: true },
    originalName: { type: String, default: "" },
    mimetype: { type: String, default: "" },
  },
  { _id: false }
);

const providerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
    },
    category: { type: String, required: true, index: true },
    areasServed: { type: [String], default: [] },
    yearsExperience: { type: Number, default: 0, min: 0 },
    bio: { type: String, default: "", maxlength: 1000 },
    documents: { type: [documentSchema], default: [] },
    status: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
      index: true,
    },
    rejectionReason: { type: String, default: "" },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0 },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

providerSchema.virtual("isVerified").get(function isVerified() {
  return this.status === "verified";
});

providerSchema.set("toJSON", { virtuals: true });
providerSchema.set("toObject", { virtuals: true });

module.exports = mongoose.model("Provider", providerSchema);

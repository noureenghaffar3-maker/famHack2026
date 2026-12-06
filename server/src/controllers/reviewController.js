const Review = require("../models/Review");
const Booking = require("../models/Booking");
const Provider = require("../models/Provider");
const asyncHandler = require("../utils/asyncHandler");
const { notify } = require("../utils/notify");

const createReview = asyncHandler(async (req, res) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({ message: "Only customers can review bookings" });
  }
  const { bookingId, rating, comment } = req.body;
  const score = Number(rating);
  if (!bookingId) return res.status(400).json({ message: "bookingId is required" });
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return res.status(400).json({ message: "Rating must be an integer from 1 to 5" });
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  if (booking.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "You can only review your own bookings" });
  }
  if (booking.status !== "Completed") {
    return res.status(400).json({ message: "Only completed bookings can be reviewed" });
  }

  const existing = await Review.findOne({ booking: booking._id });
  if (existing) return res.status(409).json({ message: "This booking is already reviewed" });

  const review = await Review.create({
    booking: booking._id,
    customer: req.user._id,
    provider: booking.provider,
    rating: score,
    comment: comment || "",
  });

  const providerProfile = await Provider.findOne({ user: booking.provider });
  const prevCount = providerProfile?.ratingCount || 0;
  const prevAvg = providerProfile?.ratingAvg || 0;
  const nextCount = prevCount + 1;
  const nextAvg = (prevAvg * prevCount + score) / nextCount;
  await Provider.updateOne(
    { user: booking.provider },
    {
      ratingAvg: Number(nextAvg.toFixed(2)),
      ratingCount: nextCount,
    }
  );

  await notify(booking.provider, {
    title: "New review received",
    message: `${req.user.name} rated a completed ${booking.serviceName} booking ${score}/5.`,
    type: "provider",
    booking: booking._id,
  });

  res.status(201).json({ review });
});

const listProviderReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ provider: req.params.providerId })
    .populate("customer", "name area")
    .sort({ createdAt: -1 })
    .limit(50);
  res.json({ reviews });
});

module.exports = { createReview, listProviderReviews };

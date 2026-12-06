const Booking = require("../models/Booking");
const asyncHandler = require("../utils/asyncHandler");

// Public, limited tracking page data. No customer PII, address or prices.
const trackBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ trackingNumber: req.params.trackingNumber })
    .populate("provider", "name")
    .populate("service", "name category");

  if (!booking) return res.status(404).json({ message: "Tracking number not found" });

  const providerName = booking.provider?.name || "";
  const firstName = providerName.split(" ")[0] || "";

  res.json({
    tracking: {
      trackingNumber: booking.trackingNumber,
      status: booking.status,
      serviceName: booking.serviceName,
      category: booking.category,
      area: booking.area,
      scheduledFor: booking.scheduledFor,
      providerFirstName: firstName,
      createdAt: booking.createdAt,
      statusHistory: booking.statusHistory.map((h) => ({ status: h.status, at: h.at })),
    },
  });
});

module.exports = { trackBooking };

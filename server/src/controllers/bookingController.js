const Booking = require("../models/Booking");
const Provider = require("../models/Provider");
const User = require("../models/User");
const Payment = require("../models/Payment");
const Availability = require("../models/Availability");
const asyncHandler = require("../utils/asyncHandler");
const { nextTrackingNumber } = require("../utils/tracking");
const { STATUS_TRANSITIONS } = require("../utils/constants");
const { notify } = require("../utils/notify");
const { assertOwner } = require("../middleware/auth");

const POPULATE = [
  { path: "customer", select: "name email phone area city" },
  { path: "provider", select: "name email phone area city" },
  { path: "service", select: "code name category minPrice maxPrice" },
];

function serializeBooking(booking) {
  const c = booking.customer;
  const p = booking.provider;
  return {
    id: booking._id,
    trackingNumber: booking.trackingNumber,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    category: booking.category,
    serviceName: booking.serviceName,
    area: booking.area,
    address: booking.address,
    notes: booking.notes,
    scheduledFor: booking.scheduledFor,
    quotedPrice: booking.quotedPrice,
    finalPrice: booking.finalPrice,
    channel: booking.channel,
    createdAt: booking.createdAt,
    customer:
      c && c.name
        ? { id: c._id, name: c.name, email: c.email, phone: c.phone, area: c.area, city: c.city }
        : c,
    provider:
      p && p.name
        ? { id: p._id, name: p.name, phone: p.phone, area: p.area, city: p.city }
        : p,
    service: booking.service,
    statusHistory: booking.statusHistory,
  };
}

function parseDate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Local (server timezone) date/slot keys, matching how providers add slots.
function localDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function localSlotKey(d) {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

async function findBookingOr404(id) {
  const booking = await Booking.findById(id).populate(POPULATE);
  return booking;
}

const createBooking = asyncHandler(async (req, res) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({ message: "Only customers can create bookings" });
  }

  const { providerId, serviceId, area, address, scheduledFor, notes, quotedPrice, channel } =
    req.body;

  if (!providerId) return res.status(400).json({ message: "Provider is required" });
  if (!area || !area.trim()) return res.status(400).json({ message: "Area is required" });
  if (!address || !address.trim()) return res.status(400).json({ message: "Address is required" });

  const providerUser = await User.findOne({ _id: providerId, role: "provider", isActive: true });
  if (!providerUser) return res.status(404).json({ message: "Provider not found" });

  const profile = await Provider.findOne({ user: providerId }).populate("service");
  if (!profile) return res.status(404).json({ message: "Provider profile not found" });
  if (profile.status !== "verified") {
    return res.status(400).json({ message: "This provider is not verified yet" });
  }

  const service = profile.service;
  if (!service || service.active === false) {
    return res.status(400).json({ message: "Service is not available" });
  }
  if (serviceId && service._id.toString() !== serviceId.toString()) {
    return res.status(400).json({ message: "Selected service does not match this provider" });
  }

  const when = parseDate(scheduledFor);
  if (!when) return res.status(400).json({ message: "A valid scheduled date/time is required" });
  if (when.getTime() < Date.now()) {
    return res.status(400).json({ message: "Scheduled time must be in the future" });
  }

  const serves = profile.areasServed || [];
  if (
    serves.length &&
    !serves.some((a) => a.toLowerCase() === String(area).trim().toLowerCase())
  ) {
    return res.status(400).json({ message: "This provider does not serve the selected area" });
  }

  let price = quotedPrice === undefined || quotedPrice === "" ? service.minPrice : Number(quotedPrice);
  if (Number.isNaN(price) || price < service.minPrice || price > service.maxPrice) {
    return res.status(400).json({
      message: `Quoted price must be between PKR ${service.minPrice} and ${service.maxPrice}`,
    });
  }

  // Prevent the same provider being double-booked for the same slot.
  const clash = await Booking.findOne({
    provider: providerId,
    status: { $nin: ["Cancelled", "Completed"] },
    scheduledFor: when,
  });
  if (clash) {
    return res.status(409).json({ message: "Provider is already booked for that time" });
  }

  const dateKey = localDateKey(when);
  const slotKey = localSlotKey(when);
  const slot = await Availability.findOne({ provider: providerId, date: dateKey, slot: slotKey });
  if (slot && slot.isBooked) {
    return res.status(409).json({ message: "That availability slot is already taken" });
  }

  const trackingNumber = await nextTrackingNumber(when.getFullYear());
  const booking = await Booking.create({
    trackingNumber,
    customer: req.user._id,
    provider: providerId,
    providerProfile: profile._id,
    service: service._id,
    category: service.category,
    serviceName: service.name,
    area: String(area).trim(),
    address: address.trim(),
    notes: notes || "",
    scheduledFor: when,
    status: "Requested",
    quotedPrice: price,
    finalPrice: 0,
    channel: ["App", "Web", "AI Assistant"].includes(channel) ? channel : "Web",
    statusHistory: [
      {
        status: "Requested",
        at: new Date(),
        by: req.user._id,
        byRole: "customer",
        note: "Booking created",
      },
    ],
  });

  if (slot) {
    slot.isBooked = true;
    slot.booking = booking._id;
    await slot.save();
  }

  await notify(providerId, {
    title: "New job request",
    message: `${req.user.name} requested ${service.name} in ${booking.area} (${trackingNumber}).`,
    type: "new_job",
    booking: booking._id,
  });

  const populated = await booking.populate(POPULATE);
  res.status(201).json({ booking: serializeBooking(populated) });
});

const listBookings = asyncHandler(async (req, res) => {
  const { status, category, area, search, from, to } = req.query;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

  const filter = {};
  if (req.user.role === "customer") filter.customer = req.user._id;
  else if (req.user.role === "provider") filter.provider = req.user._id;
  // admin: no ownership filter

  if (status && status !== "all") filter.status = status;
  if (category && category !== "all") filter.category = category;
  if (area) filter.area = { $regex: String(area), $options: "i" };
  if (search) {
    const rx = { $regex: String(search), $options: "i" };
    filter.$or = [{ trackingNumber: rx }, { serviceName: rx }, { area: rx }];
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  const total = await Booking.countDocuments(filter);
  const bookings = await Booking.find(filter)
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    bookings: bookings.map(serializeBooking),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

const getBooking = asyncHandler(async (req, res) => {
  const booking = await findBookingOr404(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });

  const ok = assertOwner(req, res, booking.customer?._id || booking.customer, {
    allowProvider: true,
    providerId: booking.provider?._id || booking.provider,
  });
  if (!ok) return;

  const payload = serializeBooking(booking);
  if (booking.paymentStatus === "paid") {
    const payment = await Payment.findOne({ booking: booking._id }).select(
      "receiptNumber amount method paidAt"
    );
    if (payment) {
      payload.payment = {
        id: payment._id,
        receiptNumber: payment.receiptNumber,
        amount: payment.amount,
        method: payment.method,
        paidAt: payment.paidAt,
      };
    }
  }

  res.json({ booking: payload });
});

const history = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  const ok = assertOwner(req, res, booking.customer, {
    allowProvider: true,
    providerId: booking.provider,
  });
  if (!ok) return;
  res.json({ statusHistory: booking.statusHistory, status: booking.status });
});

const HISTORY_NOTES = {
  Accepted: "Provider accepted the job",
  "On the way": "Provider is on the way",
  "In Progress": "Work started",
  Completed: "Work completed",
  Cancelled: "Booking cancelled",
};

const updateStatus = asyncHandler(async (req, res) => {
  if (!["provider", "admin"].includes(req.user.role)) {
    return res.status(403).json({ message: "Only providers or admins can change status" });
  }
  const { status, note } = req.body;
  if (!status) return res.status(400).json({ message: "Status is required" });

  const booking = await findBookingOr404(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });

  if (req.user.role === "provider") {
    const providerId = booking.provider?._id || booking.provider;
    if (providerId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "This booking is assigned to another provider" });
    }
  }

  const allowed = STATUS_TRANSITIONS[booking.status] || [];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      message: `Cannot change status from ${booking.status} to ${status}`,
    });
  }

  // Append-only history: existing entries are never edited or removed.
  booking.statusHistory.push({
    status,
    at: new Date(),
    by: req.user._id,
    byRole: req.user.role,
    note: note || HISTORY_NOTES[status] || "",
  });
  booking.status = status;
  if (status === "Completed" && !booking.finalPrice) {
    booking.finalPrice = booking.quotedPrice;
  }
  await booking.save();

  const customerId = booking.customer?._id || booking.customer;
  const providerId = booking.provider?._id || booking.provider;

  await notify(customerId, {
    title: `Booking ${booking.trackingNumber} ${status}`,
    message:
      status === "Completed"
        ? `Your ${booking.serviceName} job is complete. Please pay from your Sahulat Wallet.`
        : `Your booking status is now "${status}".`,
    type: "booking_status",
    booking: booking._id,
  });

  if (req.user.role === "admin" && providerId) {
    await notify(providerId, {
      title: `Booking ${booking.trackingNumber} updated`,
      message: `An admin set the status to "${status}".`,
      type: "booking_status",
      booking: booking._id,
    });
  }

  res.json({ booking: serializeBooking(booking) });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await findBookingOr404(req.params.id);
  if (!booking) return res.status(404).json({ message: "Booking not found" });

  const ok = assertOwner(req, res, booking.customer?._id || booking.customer, {
    allowProvider: true,
    providerId: booking.provider?._id || booking.provider,
  });
  if (!ok) return;

  if (["Completed", "Cancelled"].includes(booking.status)) {
    return res.status(400).json({ message: `A ${booking.status} booking cannot be cancelled` });
  }

  booking.status = "Cancelled";
  booking.statusHistory.push({
    status: "Cancelled",
    at: new Date(),
    by: req.user._id,
    byRole: req.user.role,
    note: req.body.reason || "Booking cancelled",
  });
  await booking.save();

  const customerId = booking.customer?._id || booking.customer;
  const providerId = booking.provider?._id || booking.provider;
  const recipients = req.user.role === "customer" ? [providerId] : [customerId];
  for (const recipient of recipients) {
    await notify(recipient, {
      title: `Booking ${booking.trackingNumber} cancelled`,
      message: `Booking for ${booking.serviceName} was cancelled.`,
      type: "booking_status",
      booking: booking._id,
    });
  }

  res.json({ booking: serializeBooking(booking) });
});

module.exports = {
  createBooking,
  listBookings,
  getBooking,
  history,
  updateStatus,
  cancelBooking,
  serializeBooking,
  POPULATE,
};

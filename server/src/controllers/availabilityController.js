const Availability = require("../models/Availability");
const Provider = require("../models/Provider");
const asyncHandler = require("../utils/asyncHandler");

const DATE_RX = /^\d{4}-\d{2}-\d{2}$/;
const SLOT_RX = /^([01]\d|2[0-3]):[0-5]\d$/;

const listAvailability = asyncHandler(async (req, res) => {
  const { date } = req.query;
  // Accept either the provider (user) id or the provider-profile id.
  const filter = {
    $or: [{ provider: req.params.providerId }, { providerProfile: req.params.providerId }],
  };
  if (date) filter.date = date;
  const slots = await Availability.find(filter).sort({ date: 1, slot: 1 });
  res.json({
    slots: slots.map((s) => ({
      id: s._id,
      date: s.date,
      slot: s.slot,
      isBooked: s.isBooked,
      available: !s.isBooked,
    })),
  });
});

const addSlots = asyncHandler(async (req, res) => {
  if (req.user.role !== "provider") {
    return res.status(403).json({ message: "Only providers can manage availability" });
  }
  const profile = await Provider.findOne({ user: req.user._id });
  if (!profile) return res.status(400).json({ message: "Create a provider profile first" });

  const items = Array.isArray(req.body.slots) ? req.body.slots : [];
  if (!items.length) return res.status(400).json({ message: "Provide at least one slot" });

  const created = [];
  for (const item of items) {
    if (!DATE_RX.test(item.date) || !SLOT_RX.test(item.slot)) continue;
    try {
      const doc = await Availability.create({
        provider: req.user._id,
        providerProfile: profile._id,
        date: item.date,
        slot: item.slot,
      });
      created.push(doc);
    } catch (err) {
      if (err.code !== 11000) throw err; // ignore duplicates
    }
  }

  res.status(201).json({ created: created.length });
});

const removeSlot = asyncHandler(async (req, res) => {
  const slot = await Availability.findOneAndDelete({
    _id: req.params.id,
    provider: req.user._id,
    isBooked: false,
  });
  if (!slot) return res.status(404).json({ message: "Slot not found or already booked" });
  res.json({ message: "Slot removed" });
});

module.exports = { listAvailability, addSlots, removeSlot };

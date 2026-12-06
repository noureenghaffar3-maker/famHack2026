const Payment = require("../models/Payment");
const Booking = require("../models/Booking");
const User = require("../models/User");
const WalletTransaction = require("../models/WalletTransaction");
const asyncHandler = require("../utils/asyncHandler");
const { nextReceiptNumber } = require("../utils/tracking");
const { notify } = require("../utils/notify");
const { POPULATE, serializeBooking } = require("./bookingController");

const getWallet = asyncHandler(async (req, res) => {
  const transactions = await WalletTransaction.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(25)
    .populate("booking", "trackingNumber serviceName");
  res.json({ balance: req.user.walletBalance, transactions });
});

const topUp = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
    return res.status(400).json({ message: "Enter an amount between 1 and 100,000" });
  }
  const updated = await User.findByIdAndUpdate(
    req.user._id,
    { $inc: { walletBalance: amount } },
    { new: true }
  );
  const txn = await WalletTransaction.create({
    user: req.user._id,
    type: "credit",
    amount,
    balanceAfter: updated.walletBalance,
    reason: "Wallet top-up (simulated)",
  });
  res.status(201).json({ balance: updated.walletBalance, transaction: txn });
});

const pay = asyncHandler(async (req, res) => {
  if (req.user.role !== "customer") {
    return res.status(403).json({ message: "Only customers can pay for bookings" });
  }
  const { bookingId, idempotencyKey } = req.body;
  if (!bookingId || !idempotencyKey) {
    return res.status(400).json({ message: "bookingId and idempotencyKey are required" });
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  if (booking.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({ message: "You can only pay for your own bookings" });
  }

  // Idempotent replay: already-paid booking or seen key returns the same payment.
  const alreadyForBooking = await Payment.findOne({ booking: booking._id });
  if (alreadyForBooking) {
    return res.json({ payment: alreadyForBooking, idempotent: true });
  }
  const seenKey = await Payment.findOne({
    customer: req.user._id,
    idempotencyKey,
  });
  if (seenKey) {
    return res.json({ payment: seenKey, idempotent: true });
  }

  const amount = booking.finalPrice > 0 ? booking.finalPrice : booking.quotedPrice;
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: "Booking has no payable amount" });
  }

  // Atomic balance check + debit prevents double spending under concurrency.
  const debited = await User.findOneAndUpdate(
    { _id: req.user._id, walletBalance: { $gte: amount } },
    { $inc: { walletBalance: -amount } },
    { new: true }
  );
  if (!debited) {
    return res.status(400).json({ message: "Insufficient wallet balance" });
  }

  let payment;
  try {
    payment = await Payment.create({
      booking: booking._id,
      customer: req.user._id,
      amount,
      method: "Wallet",
      idempotencyKey,
      receiptNumber: nextReceiptNumber(),
    });
  } catch (err) {
    // Roll back the debit if the insert lost a race (duplicate key).
    await User.updateOne({ _id: req.user._id }, { $inc: { walletBalance: amount } });
    if (err.code === 11000) {
      const existing = await Payment.findOne({
        $or: [{ booking: booking._id }, { customer: req.user._id, idempotencyKey }],
      });
      if (existing) return res.json({ payment: existing, idempotent: true });
    }
    throw err;
  }

  const txn = await WalletTransaction.create({
    user: req.user._id,
    type: "debit",
    amount,
    balanceAfter: debited.walletBalance,
    reason: `Payment for ${booking.trackingNumber}`,
    booking: booking._id,
    payment: payment._id,
  });

  booking.paymentStatus = "paid";
  if (!booking.finalPrice) booking.finalPrice = amount;
  await booking.save();

  await notify(booking.provider, {
    title: "Payment received",
    message: `Customer paid PKR ${amount.toLocaleString()} for ${booking.trackingNumber}.`,
    type: "payment",
    booking: booking._id,
  });

  res.status(201).json({
    payment,
    walletBalance: debited.walletBalance,
    transaction: txn,
  });
});

const getReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id).populate({
    path: "booking",
    populate: POPULATE,
  });
  if (!payment) return res.status(404).json({ message: "Receipt not found" });

  const ownerId = payment.customer?.toString();
  if (ownerId !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({ message: "You can only view your own receipts" });
  }

  res.json({
    receipt: {
      id: payment._id,
      receiptNumber: payment.receiptNumber,
      method: payment.method,
      status: payment.status,
      amount: payment.amount,
      paidAt: payment.paidAt,
    },
    booking: serializeBooking(payment.booking),
  });
});

// Public receipt verification used by the tracking/QR flow (limited fields).
const getPublicReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ receiptNumber: req.params.receiptNumber }).populate({
    path: "booking",
    select: "trackingNumber serviceName category status scheduledFor area paymentStatus",
  });
  if (!payment) return res.status(404).json({ message: "Receipt not found" });
  res.json({
    receipt: {
      receiptNumber: payment.receiptNumber,
      method: payment.method,
      status: payment.status,
      amount: payment.amount,
      paidAt: payment.paidAt,
    },
    booking: payment.booking,
  });
});

module.exports = { getWallet, topUp, pay, getReceipt, getPublicReceipt };

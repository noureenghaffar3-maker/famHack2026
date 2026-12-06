const crypto = require("crypto");
const Counter = require("../models/Counter");

async function nextTrackingNumber(year = new Date().getFullYear()) {
  const seq = await Counter.next(`booking-${year}`);
  return `SH-${year}-${String(seq).padStart(4, "0")}`;
}

function nextReceiptNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RC-${stamp}-${rand}`;
}

module.exports = { nextTrackingNumber, nextReceiptNumber };

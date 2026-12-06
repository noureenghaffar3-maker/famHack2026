const Notification = require("../models/Notification");

async function notify(userId, { title, message, type = "system", booking = null }) {
  if (!userId) return null;
  return Notification.create({ user: userId, title, message, type, booking });
}

module.exports = { notify };

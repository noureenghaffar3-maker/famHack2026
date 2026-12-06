const ROLES = ["customer", "provider", "admin"];

const BOOKING_STATUSES = [
  "Requested",
  "Accepted",
  "On the way",
  "In Progress",
  "Completed",
  "Cancelled",
];

// Allowed forward transitions. Cancellation is handled separately so that
// providers/admins can cancel before work starts.
const STATUS_TRANSITIONS = {
  Requested: ["Accepted", "Cancelled"],
  Accepted: ["On the way", "Cancelled"],
  "On the way": ["In Progress", "Cancelled"],
  "In Progress": ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

const CATEGORIES = ["Home Services", "Health", "Bills & Top-ups", "Education"];

const PAYMENT_METHODS = ["Wallet"];

module.exports = {
  ROLES,
  BOOKING_STATUSES,
  STATUS_TRANSITIONS,
  CATEGORIES,
  PAYMENT_METHODS,
};

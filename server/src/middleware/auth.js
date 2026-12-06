const jwt = require("jsonwebtoken");
const config = require("../config/env");
const User = require("../models/User");

async function protect(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const payload = jwt.verify(token, config.jwtSecret);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: "Account not found or disabled" });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ message: "Authentication required" });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission for this action" });
    }
    next();
  };
}

// Ownership guard for resources that belong to a user (booking.customer etc.)
function assertOwner(req, res, ownerId, { allowAdmin = true, allowProvider = false, providerId } = {}) {
  const uid = req.user._id.toString();
  const owner = ownerId?.toString();
  const provider = providerId?.toString();
  const isOwner = owner === uid;
  const isProvider = allowProvider && provider === uid;
  const isAdmin = allowAdmin && req.user.role === "admin";
  if (!isOwner && !isProvider && !isAdmin) {
    res.status(403).json({ message: "You can only access your own records" });
    return false;
  }
  return true;
}

module.exports = { protect, authorize, assertOwner };

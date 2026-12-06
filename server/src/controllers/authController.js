const User = require("../models/User");
const Provider = require("../models/Provider");
const config = require("../config/env");
const { signToken } = require("../utils/token");
const asyncHandler = require("../utils/asyncHandler");

function validateEmailPassword(email, password) {
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return "A valid email is required";
  if (!password || password.length < 6) return "Password must be at least 6 characters";
  return null;
}

const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, area, city, preferredLanguage } = req.body;

  const err = validateEmailPassword(email, password);
  if (err) return res.status(400).json({ message: err });
  if (!name || name.trim().length < 2) {
    return res.status(400).json({ message: "Name is required" });
  }
  if (role && !["customer", "provider"].includes(role)) {
    return res.status(400).json({ message: "Role must be customer or provider" });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "Email is already registered" });

  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase(),
    password,
    role: role || "customer",
    phone: phone || "",
    area: area || "",
    city: city || "Karachi",
    preferredLanguage: preferredLanguage || "English",
    // Customers get a simulated prepaid wallet so the demo can pay instantly.
    walletBalance: (role || "customer") === "customer" ? config.initialWalletBalance : 0,
  });

  const token = signToken(user);
  res.status(201).json({ token, user: user.toSafeJSON() });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user) return res.status(401).json({ message: "Invalid email or password" });

  const ok = await user.comparePassword(password);
  if (!ok) return res.status(401).json({ message: "Invalid email or password" });
  if (!user.isActive) return res.status(403).json({ message: "Account is disabled" });

  const token = signToken(user);
  res.json({ token, user: user.toSafeJSON() });
});

const me = asyncHandler(async (req, res) => {
  const payload = { user: req.user.toSafeJSON() };
  if (req.user.role === "provider") {
    payload.providerProfile = await Provider.findOne({ user: req.user._id }).populate(
      "service",
      "code name category minPrice maxPrice"
    );
  }
  res.json(payload);
});

const adminRegister = asyncHandler(async (req, res) => {
  const { name, email, password, inviteCode } = req.body;
  if (!inviteCode || inviteCode !== config.adminInviteCode) {
    return res.status(403).json({ message: "A valid admin invite code is required" });
  }
  const err = validateEmailPassword(email, password);
  if (err) return res.status(400).json({ message: err });
  if (!name) return res.status(400).json({ message: "Name is required" });

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "Email is already registered" });

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    role: "admin",
    walletBalance: 0,
  });

  res.status(201).json({ token: signToken(user), user: user.toSafeJSON() });
});

module.exports = { register, login, me, adminRegister };

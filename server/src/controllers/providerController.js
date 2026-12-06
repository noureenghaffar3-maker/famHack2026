const path = require("path");
const Provider = require("../models/Provider");
const Service = require("../models/Service");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const config = require("../config/env");
const cloudinary = require("../utils/cloudinary");
const { notify } = require("../utils/notify");

function parseAreas(input) {
  if (Array.isArray(input)) return input.map((a) => String(a).trim()).filter(Boolean);
  if (typeof input === "string") {
    return input
      .split(/[,;]/)
      .map((a) => a.trim())
      .filter(Boolean);
  }
  return [];
}

function documentToUrl(file) {
  return `/uploads/${file.filename}`;
}

async function resolveDocumentUrls(files) {
  const docs = [];
  for (const file of files) {
    let url = documentToUrl(file);
    if (cloudinary.enabled()) {
      try {
        const remote = await cloudinary.uploadDocument(file.path);
        if (remote) url = remote;
      } catch (err) {
        console.error("[cloudinary] upload failed, using local file:", err.message);
      }
    }
    docs.push({
      url,
      filename: file.filename,
      originalName: file.originalname,
      mimetype: file.mimetype,
    });
  }
  return docs;
}

function serializeProvider(provider, { includeUser = true } = {}) {
  const base = {
    id: provider._id,
    userId: provider.user?._id || provider.user,
    category: provider.category,
    areasServed: provider.areasServed,
    yearsExperience: provider.yearsExperience,
    bio: provider.bio,
    status: provider.status,
    rejectionReason: provider.rejectionReason,
    ratingAvg: Number(Number(provider.ratingAvg).toFixed(2)),
    ratingCount: provider.ratingCount,
    verified: provider.status === "verified",
    documents: provider.documents,
    service: provider.service,
    createdAt: provider.createdAt,
  };
  if (includeUser && provider.user && provider.user.name) {
    base.user = {
      id: provider.user._id,
      name: provider.user.name,
      phone: provider.user.phone,
      area: provider.user.area,
      city: provider.user.city,
    };
  }
  return base;
}

// Provider submits or updates their application with documents.
const apply = asyncHandler(async (req, res) => {
  if (req.user.role !== "provider") {
    return res.status(403).json({ message: "Only provider accounts can apply" });
  }
  const { serviceId, yearsExperience, bio, areasServed } = req.body;
  if (!serviceId) return res.status(400).json({ message: "Service is required" });

  const service = await Service.findById(serviceId);
  if (!service) return res.status(404).json({ message: "Service not found" });

  const files = req.files || [];
  let existing = await Provider.findOne({ user: req.user._id });
  if (!existing && files.length === 0) {
    return res.status(400).json({ message: "At least one verification document is required" });
  }

  const newDocs = await resolveDocumentUrls(files);
  const areas = parseAreas(areasServed);

  if (existing) {
    if (existing.status === "verified") {
      return res.status(400).json({ message: "Your provider profile is already verified" });
    }
    existing.service = service._id;
    existing.category = service.category;
    existing.yearsExperience = Number(yearsExperience) || existing.yearsExperience;
    existing.bio = bio !== undefined ? bio : existing.bio;
    existing.areasServed = areas.length ? areas : existing.areasServed;
    if (newDocs.length) existing.documents.push(...newDocs);
    existing.status = "pending";
    existing.rejectionReason = "";
    await existing.save();
  } else {
    existing = await Provider.create({
      user: req.user._id,
      service: service._id,
      category: service.category,
      yearsExperience: Number(yearsExperience) || 0,
      bio: bio || "",
      areasServed: areas,
      documents: newDocs,
      status: "pending",
    });
  }

  const populated = await existing.populate({
    path: "service",
    select: "code name category minPrice maxPrice",
  });
  res.status(201).json({ profile: serializeProvider(populated) });
});

const myProfile = asyncHandler(async (req, res) => {
  const provider = await Provider.findOne({ user: req.user._id })
    .populate("user", "name phone email area city")
    .populate("service", "code name category minPrice maxPrice");
  if (!provider) return res.status(404).json({ message: "No provider profile yet" });
  res.json({ profile: serializeProvider(provider) });
});

// Public list of verified providers, filterable by category / area / service.
const listProviders = asyncHandler(async (req, res) => {
  const { category, area, serviceId, search } = req.query;
  const filter = { status: "verified" };
  if (category) filter.category = category;
  if (serviceId) filter.service = serviceId;
  if (area) filter.areasServed = { $regex: new RegExp(`^${escapeRegex(area)}$`, "i") };

  let providers = await Provider.find(filter)
    .populate("user", "name phone area city")
    .populate("service", "code name category minPrice maxPrice minPrice")
    .sort({ ratingAvg: -1, ratingCount: -1 });

  if (search) {
    const q = search.toLowerCase();
    providers = providers.filter(
      (p) =>
        p.user?.name?.toLowerCase().includes(q) ||
        p.service?.name?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }

  res.json({ providers: providers.map((p) => serializeProvider(p)) });
});

const getProvider = asyncHandler(async (req, res) => {
  const provider = await Provider.findById(req.params.id)
    .populate("user", "name phone area city")
    .populate("service", "code name category minPrice maxPrice");
  if (!provider) return res.status(404).json({ message: "Provider not found" });
  res.json({ provider: serializeProvider(provider) });
});

// Admin: list applications awaiting verification (pending or rejected).
const listApplications = asyncHandler(async (req, res) => {
  const status = req.query.status || "pending";
  const filter = status === "all" ? {} : { status };
  const providers = await Provider.find(filter)
    .populate("user", "name email phone area city")
    .populate("service", "code name category")
    .sort({ createdAt: -1 });
  res.json({ providers: providers.map((p) => serializeProvider(p)) });
});

const verifyProvider = asyncHandler(async (req, res) => {
  const { decision, reason } = req.body;
  if (!["verified", "rejected"].includes(decision)) {
    return res.status(400).json({ message: "Decision must be verified or rejected" });
  }
  const provider = await Provider.findById(req.params.id).populate("user", "name email");
  if (!provider) return res.status(404).json({ message: "Provider not found" });

  provider.status = decision;
  provider.rejectionReason = decision === "rejected" ? reason || "Documents not valid" : "";
  provider.verifiedAt = decision === "verified" ? new Date() : null;
  await provider.save();

  await notify(provider.user._id || provider.user, {
    title: decision === "verified" ? "Provider application approved" : "Provider application rejected",
    message:
      decision === "verified"
        ? "Your Sahulat provider profile is now verified. You can start receiving jobs."
        : `Your application was rejected: ${provider.rejectionReason}. You may re-apply with valid documents.`,
    type: "provider",
  });

  res.json({ profile: serializeProvider(provider) });
});

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

module.exports = {
  apply,
  myProfile,
  listProviders,
  getProvider,
  listApplications,
  verifyProvider,
};

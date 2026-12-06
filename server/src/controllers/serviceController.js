const Service = require("../models/Service");
const asyncHandler = require("../utils/asyncHandler");

const listServices = asyncHandler(async (req, res) => {
  const filter = { active: true };
  if (req.query.category) filter.category = req.query.category;
  const services = await Service.find(filter).sort({ category: 1, name: 1 });
  res.json({ services });
});

const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) return res.status(404).json({ message: "Service not found" });
  res.json({ service });
});

module.exports = { listServices, getService };

const PDFDocument = require("pdfkit");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const Provider = require("../models/Provider");
const User = require("../models/User");
const Service = require("../models/Service");
const asyncHandler = require("../utils/asyncHandler");
const { POPULATE, serializeBooking } = require("./bookingController");

function bookingFilter(query = {}) {
  const { status = "all", category = "all", search } = query;
  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (category && category !== "all") filter.category = category;
  if (search) {
    const rx = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ trackingNumber: rx }, { serviceName: rx }, { area: rx }];
  }
  return filter;
}

function toMap(rows) {
  return rows.reduce((acc, r) => {
    acc[r._id || "Unknown"] = r.count;
    return acc;
  }, {});
}

const stats = asyncHandler(async (_req, res) => {
  const [byStatusRows, byCategoryRows, byAreaRows, revenueRows, monthlyRows] = await Promise.all([
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $group: { _id: "$area", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Payment.aggregate([
      { $match: { status: "success" } },
      { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
    ]),
    Payment.aggregate([
      { $match: { status: "success" } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$paidAt" } },
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  const [totalBookings, totalCustomers, totalProviders, verifiedProviders, pendingProviders, totalServices] =
    await Promise.all([
      Booking.countDocuments(),
      User.countDocuments({ role: "customer" }),
      User.countDocuments({ role: "provider" }),
      Provider.countDocuments({ status: "verified" }),
      Provider.countDocuments({ status: "pending" }),
      Service.countDocuments({ active: true }),
    ]);

  const recent = await Booking.find().populate(POPULATE).sort({ createdAt: -1 }).limit(6);

  res.json({
    totals: {
      bookings: totalBookings,
      customers: totalCustomers,
      providers: totalProviders,
      verifiedProviders,
      pendingProviders,
      services: totalServices,
      revenue: revenueRows[0]?.total || 0,
      payments: revenueRows[0]?.count || 0,
    },
    byStatus: toMap(byStatusRows),
    byCategory: toMap(byCategoryRows),
    byArea: byAreaRows.map((r) => ({ area: r._id || "Unknown", count: r.count })),
    monthlyRevenue: monthlyRows.map((r) => ({ month: r._id, total: r.total, count: r.count })),
    recentBookings: recent.map(serializeBooking),
  });
});

const exportBookingsCsv = asyncHandler(async (req, res) => {
  const bookings = await Booking.find(bookingFilter(req.query))
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .limit(5000);
  const header = [
    "tracking_number",
    "status",
    "payment_status",
    "service",
    "category",
    "area",
    "customer",
    "provider",
    "scheduled_for",
    "quoted_price_pkr",
    "final_price_pkr",
    "created_at",
  ];
  const escape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = bookings.map((b) =>
    [
      b.trackingNumber,
      b.status,
      b.paymentStatus,
      b.serviceName,
      b.category,
      b.area,
      b.customer?.name || "",
      b.provider?.name || "",
      b.scheduledFor?.toISOString?.() || "",
      b.quotedPrice,
      b.finalPrice,
      b.createdAt?.toISOString?.() || "",
    ]
      .map(escape)
      .join(",")
  );

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="sahulat-bookings.csv"');
  res.send([header.join(","), ...rows].join("\n"));
});

const PDF_COLUMNS = [
  { key: "trackingNumber", label: "Tracking", width: 80 },
  { key: "status", label: "Status", width: 70 },
  { key: "serviceName", label: "Service", width: 110 },
  { key: "category", label: "Category", width: 85 },
  { key: "area", label: "Area", width: 80 },
  { key: "customer", label: "Customer", width: 105 },
  { key: "provider", label: "Provider", width: 105 },
  { key: "amount", label: "Amount", width: 55 },
  { key: "date", label: "Date", width: 50 },
];

function drawPdfHeader(doc) {
  const top = doc.y;
  let x = 36;
  doc.font("Helvetica-Bold").fontSize(8).fillColor("#0B1B2B");
  for (const col of PDF_COLUMNS) {
    doc.text(col.label, x, top, { width: col.width, lineBreak: false });
    x += col.width;
  }
  doc
    .moveTo(36, top + 12)
    .lineTo(36 + PDF_COLUMNS.reduce((sum, c) => sum + c.width, 0), top + 12)
    .strokeColor("#CBD5E1")
    .lineWidth(0.5)
    .stroke();
  doc.y = top + 17;
}

const exportBookingsPdf = asyncHandler(async (req, res) => {
  const bookings = await Booking.find(bookingFilter(req.query))
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .limit(5000);

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", 'attachment; filename="sahulat-bookings.pdf"');

  const doc = new PDFDocument({ size: "A4", layout: "landscape", margin: 36 });
  doc.pipe(res);

  doc.font("Helvetica-Bold").fontSize(18).fillColor("#0B1B2B").text("Sahulat - Bookings report");
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#64748B")
    .text(
      `Generated ${new Date().toLocaleString("en-PK")}  |  ${bookings.length} record(s)  |  filter: ${
        req.query.status || "all"
      } / ${req.query.category || "all"}${req.query.search ? ` / "${req.query.search}"` : ""}`
    );
  doc.moveDown(0.6);
  drawPdfHeader(doc);

  const totalWidth = PDF_COLUMNS.reduce((sum, c) => sum + c.width, 0);
  bookings.forEach((b, idx) => {
    if (doc.y > doc.page.height - 50) {
      doc.addPage();
      drawPdfHeader(doc);
    }
    const y = doc.y;
    if (idx % 2 === 1) {
      doc.rect(36, y - 3, totalWidth, 15).fill("#F8FAFC");
    }
    const values = {
      trackingNumber: b.trackingNumber,
      status: b.status,
      serviceName: b.serviceName,
      category: b.category,
      area: b.area,
      customer: b.customer?.name || "-",
      provider: b.provider?.name || "-",
      amount: `PKR ${Number(b.finalPrice || b.quotedPrice || 0).toLocaleString("en-PK")}`,
      date: b.createdAt ? new Date(b.createdAt).toISOString().slice(0, 10) : "-",
    };
    let x = 36;
    doc.font("Helvetica").fontSize(7.5).fillColor("#334155");
    for (const col of PDF_COLUMNS) {
      const maxChars = Math.max(4, Math.floor(col.width / 4.2));
      let text = String(values[col.key] ?? "");
      if (text.length > maxChars) text = `${text.slice(0, maxChars - 3)}...`;
      doc.text(text, x, y, { width: col.width, lineBreak: false });
      x += col.width;
    }
    doc.y = y + 15;
  });

  if (bookings.length === 0) {
    doc.font("Helvetica").fontSize(10).fillColor("#94A3B8").text("No bookings match this filter.");
  }
  doc.end();
});

module.exports = { stats, exportBookingsCsv, exportBookingsPdf };

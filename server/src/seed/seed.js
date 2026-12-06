const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { parse } = require("csv-parse/sync");

const config = require("../config/env");
const User = require("../models/User");
const Service = require("../models/Service");
const Provider = require("../models/Provider");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const WalletTransaction = require("../models/WalletTransaction");
const Notification = require("../models/Notification");
const Review = require("../models/Review");
const Availability = require("../models/Availability");
const Counter = require("../models/Counter");

const DATA_DIR = path.join(__dirname, "..", "..", "data");
const BOOKING_ORDER = ["Requested", "Accepted", "On the way", "In Progress", "Completed"];
const PACK_STATUS = {
  Pending: "Requested",
  Accepted: "Accepted",
  "On the way": "On the way",
  "In Progress": "In Progress",
  Completed: "Completed",
  Cancelled: "Cancelled",
  "No-show": "Cancelled",
};

function readCsv(name) {
  const raw = fs.readFileSync(path.join(DATA_DIR, name), "utf8");
  return parse(raw, { columns: true, skip_empty_lines: true, trim: true });
}

function readServices() {
  return readCsv("services.csv").map((row) => ({
    code: row.service_id,
    name: row.service_name,
    category: row.category,
    minPrice: Number(row.min_price_pkr),
    maxPrice: Number(row.max_price_pkr),
    description: `${row.service_name} - ${row.category} service in Karachi.`,
    active: true,
  }));
}

function readProviders() {
  return JSON.parse(fs.readFileSync(path.join(DATA_DIR, "providers.json"), "utf8"));
}

function providerEmail(providerId) {
  return `${String(providerId).toLowerCase()}@sahulat.pk`;
}

function parsePkt(value, fallback = new Date()) {
  if (!value) return fallback;
  const d = new Date(`${String(value).replace(" ", "T")}+05:00`);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

function parseDateOnly(value, fallback = new Date()) {
  if (!value) return fallback;
  const d = new Date(`${value}T09:00:00+05:00`);
  return Number.isNaN(d.getTime()) ? fallback : d;
}

function mapMethod(value) {
  const method = String(value || "").trim();
  if (method === "Sahulat Wallet") return "Wallet";
  const allowed = ["Wallet", "Card", "JazzCash", "Easypaisa", "Raast", "Cash on Service"];
  return allowed.includes(method) ? method : "Wallet";
}

function buildHistory(finalStatus, customerId, providerId, bookedAt, scheduledFor) {
  if (finalStatus === "Requested") {
    return [{ status: "Requested", at: bookedAt, by: customerId, byRole: "customer", note: "Booking created" }];
  }
  if (finalStatus === "Cancelled") {
    const cancelledAt = new Date(Math.max(bookedAt.getTime() + 3600e3, scheduledFor.getTime() - 3600e3));
    return [
      { status: "Requested", at: bookedAt, by: customerId, byRole: "customer", note: "Booking created" },
      { status: "Cancelled", at: cancelledAt, by: customerId, byRole: "customer", note: "Cancelled" },
    ];
  }
  const idx = Math.max(0, BOOKING_ORDER.indexOf(finalStatus));
  return BOOKING_ORDER.slice(0, idx + 1).map((status, i) => ({
    status,
    at: i === 0 ? bookedAt : new Date(scheduledFor.getTime() + (i - idx) * 3600e3),
    by: i === 0 ? customerId : providerId,
    byRole: i === 0 ? "customer" : "provider",
    note: i === 0 ? "Booking created" : "",
  }));
}

async function clearAll() {
  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    Provider.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    WalletTransaction.deleteMany({}),
    Notification.deleteMany({}),
    Review.deleteMany({}),
    Availability.deleteMany({}),
    Counter.deleteMany({}),
  ]);
}

async function seedDatabase({ reset = true, log = console.log } = {}) {
  if (reset) await clearAll();

  // ---- Services (all 17 from the Sahulat data pack) ----
  const serviceDocs = await Service.insertMany(readServices());
  const serviceByCode = new Map(serviceDocs.map((s) => [s.code, s]));
  log(`[seed] services: ${serviceDocs.length}`);

  const customerHash = await bcrypt.hash(config.seed.customerPassword, 10);
  const providerHash = await bcrypt.hash(config.seed.providerPassword, 10);
  const adminHash = await bcrypt.hash(config.seed.adminPassword, 10);

  const customerRows = readCsv("customers.csv");
  const providerRows = readProviders();

  // ---- Users: demo accounts + full data pack (customers + providers) ----
  const usersToInsert = [
    {
      name: "Ayesha Khan",
      email: config.seed.customerEmail.toLowerCase(),
      password: customerHash,
      role: "customer",
      phone: "0300-1234567",
      area: "Gulshan-e-Iqbal",
      city: "Karachi",
      preferredLanguage: "Roman Urdu",
      walletBalance: config.initialWalletBalance,
    },
    {
      name: "Bilal Ahmed",
      email: config.seed.providerEmail.toLowerCase(),
      password: providerHash,
      role: "provider",
      phone: "0301-7654321",
      area: "Gulshan-e-Iqbal",
      city: "Karachi",
      preferredLanguage: "English",
      walletBalance: 0,
    },
    {
      name: "Sana Admin",
      email: config.seed.adminEmail.toLowerCase(),
      password: adminHash,
      role: "admin",
      phone: "0302-1112223",
      area: "Clifton",
      city: "Karachi",
      preferredLanguage: "English",
      walletBalance: 0,
    },
  ];

  for (const c of customerRows) {
    if (!c.customer_id || !c.email) continue;
    const createdAt = parseDateOnly(c.signup_date);
    usersToInsert.push({
      name: c.full_name || "Sahulat Customer",
      email: String(c.email).toLowerCase(),
      password: customerHash,
      role: "customer",
      phone: c.phone || "",
      area: c.area || "",
      city: c.city || "Karachi",
      preferredLanguage: ["English", "Roman Urdu", "Urdu"].includes(c.preferred_language)
        ? c.preferred_language
        : "English",
      walletBalance: 0,
      createdAt,
      updatedAt: createdAt,
    });
  }

  for (const p of providerRows) {
    const areas = String(p.areas_served || "").split(";").filter(Boolean);
    const joinedAt = parseDateOnly(p.joined_date);
    usersToInsert.push({
      name: p.provider_name,
      email: providerEmail(p.provider_id),
      password: providerHash,
      role: "provider",
      phone: `03${String(10 + (Number(String(p.provider_id).slice(1)) % 89)).padStart(2, "0")}-5550000`,
      area: areas[0] || "Karachi",
      city: "Karachi",
      preferredLanguage: "English",
      walletBalance: 0,
      createdAt: joinedAt,
      updatedAt: joinedAt,
    });
  }

  const seenEmails = new Set();
  const uniqueUsers = usersToInsert.filter((u) => {
    const email = u.email.toLowerCase();
    if (seenEmails.has(email)) return false;
    seenEmails.add(email);
    return true;
  });

  const insertedUsers = await User.insertMany(uniqueUsers);
  const userByEmail = new Map(insertedUsers.map((u) => [u.email, u]));
  const customerByPackId = new Map(
    customerRows.map((c) => [c.customer_id, userByEmail.get(String(c.email).toLowerCase())])
  );

  const demoCustomer = userByEmail.get(config.seed.customerEmail.toLowerCase());
  const demoProvider = userByEmail.get(config.seed.providerEmail.toLowerCase());
  const demoAdmin = userByEmail.get(config.seed.adminEmail.toLowerCase());
  const customerCount = insertedUsers.filter((u) => u.role === "customer").length;
  const providerCount = insertedUsers.filter((u) => u.role === "provider").length;
  log(
    `[seed] users: ${insertedUsers.length} (${customerCount} customers, ${providerCount} providers, 1 admin)`
  );

  // ---- Provider profiles (demo + all data-pack providers) ----
  const profilesToInsert = [];
  const acRepair = serviceByCode.get("S001");
  profilesToInsert.push({
    user: demoProvider._id,
    service: acRepair._id,
    category: acRepair.category,
    areasServed: ["Gulshan-e-Iqbal", "DHA", "Clifton", "PECHS", "North Nazimabad"],
    yearsExperience: 6,
    bio: "Certified AC repair and maintenance technician serving Karachi.",
    documents: [
      { url: "/uploads/seed-demo-id.pdf", filename: "seed-demo-id.pdf", originalName: "demo-id.pdf", mimetype: "application/pdf" },
    ],
    status: "verified",
    verifiedAt: new Date(),
    ratingAvg: 4.7,
    ratingCount: 0,
  });

  for (const p of providerRows) {
    const user = userByEmail.get(providerEmail(p.provider_id));
    const service = serviceByCode.get(p.service_id);
    if (!user || !service) continue;
    profilesToInsert.push({
      user: user._id,
      service: service._id,
      category: p.category || service.category,
      areasServed: String(p.areas_served || "").split(";").filter(Boolean),
      yearsExperience: Number(p.years_experience) || 0,
      bio: `${p.provider_name} - ${service.name} specialist.`,
      documents: [
        { url: "/uploads/seed-verified.pdf", filename: "seed-verified.pdf", originalName: "verified.pdf", mimetype: "application/pdf" },
      ],
      status: p.verified === false ? "pending" : "verified",
      verifiedAt: p.verified === false ? null : new Date(),
      ratingAvg: Number(p.rating_avg) || 0,
      ratingCount: 0,
    });
  }

  const profileDocs = await Provider.insertMany(profilesToInsert);
  const profileByUser = new Map(profileDocs.map((p) => [p.user.toString(), p]));
  const profileByPackId = new Map();
  for (const p of providerRows) {
    const user = userByEmail.get(providerEmail(p.provider_id));
    const profile = user ? profileByUser.get(user._id.toString()) : null;
    if (user && profile) profileByPackId.set(p.provider_id, { user, profile });
  }
  log(`[seed] provider profiles: ${profileDocs.length}`);

  // ---- Availability: demo provider + full data-pack slots ----
  const slots = ["09:00", "11:00", "13:00", "15:00", "17:00"];
  const availabilityToInsert = [];
  for (let d = 1; d <= 5; d += 1) {
    const date = new Date();
    date.setDate(date.getDate() + d);
    const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate()
    ).padStart(2, "0")}`;
    for (const slot of slots) {
      availabilityToInsert.push({
        provider: demoProvider._id,
        providerProfile: profileByUser.get(demoProvider._id.toString())._id,
        date: dateKey,
        slot,
      });
    }
  }

  const seenSlots = new Set();
  for (const row of readCsv("provider_availability.csv")) {
    const key = `${row.provider_id}|${row.date}|${row.slot}`;
    if (seenSlots.has(key)) continue;
    const target = profileByPackId.get(row.provider_id);
    if (!target) continue;
    seenSlots.add(key);
    availabilityToInsert.push({
      provider: target.user._id,
      providerProfile: target.profile._id,
      date: row.date,
      slot: row.slot,
      isBooked: false,
    });
  }
  await Availability.insertMany(availabilityToInsert);
  log(`[seed] availability slots: ${availabilityToInsert.length}`);

  // ---- Imported bookings + payments (full data pack) ----
  const packPayments = readCsv("payments.csv");
  const paymentByBooking = new Map(packPayments.map((p) => [p.booking_id, p]));

  let counter = 0;
  const bookingDocs = [];
  const paidBookingRefs = [];
  const packBookingInfo = new Map();

  // Demo bookings across statuses / categories (kept first for the live demo accounts).
  const statuses = [
    "Requested",
    "Accepted",
    "On the way",
    "In Progress",
    "Completed",
    "Completed",
    "Cancelled",
    "Requested",
  ];
  for (let i = 0; i < statuses.length; i += 1) {
    const profile =
      i === 0
        ? profileByUser.get(demoProvider._id.toString())
        : profileDocs[(i + 1) % profileDocs.length];
    const providerUser = insertedUsers.find((u) => u._id.toString() === profile.user.toString());
    const service = serviceDocs.find((s) => s._id.toString() === profile.service.toString());
    const area = profile.areasServed?.[0] || "Gulshan-e-Iqbal";
    const status = statuses[i];
    counter += 1;
    const year = new Date().getFullYear();
    const trackingNumber = `SH-${year}-${String(counter).padStart(4, "0")}`;
    const scheduledFor = new Date(Date.now() + (i + 1) * 24 * 3600e3);
    const price = Math.round((service.minPrice + service.maxPrice) / 2);

    const booking = new Booking({
      trackingNumber,
      customer: demoCustomer._id,
      provider: providerUser._id,
      providerProfile: profile._id,
      service: service._id,
      category: service.category,
      serviceName: service.name,
      area,
      address: `${area}, Karachi`,
      notes: i === 0 ? "Please call before arriving." : "",
      scheduledFor,
      status,
      quotedPrice: price,
      finalPrice: status === "Completed" ? price : 0,
      paymentStatus: status === "Completed" ? "paid" : "unpaid",
      channel: i % 2 === 0 ? "App" : "Web",
      statusHistory: buildHistory(status, demoCustomer._id, providerUser._id, new Date(), scheduledFor),
    });
    bookingDocs.push(booking);
    if (status === "Completed") paidBookingRefs.push(booking);
  }

  // Imported historical bookings from the data pack (reserve 0100+ for tracking numbers).
  const packBookings = readCsv("bookings.csv");
  for (let i = 0; i < packBookings.length; i += 1) {
    const row = packBookings[i];
    const customer = customerByPackId.get(row.customer_id);
    const provider = profileByPackId.get(row.provider_id);
    const service = serviceByCode.get(row.service_id);
    if (!customer || !provider || !service) continue;

    const bookedAt = parsePkt(row.booked_at);
    const scheduledFor = parseDateOnly(row.scheduled_for, bookedAt);
    const status = PACK_STATUS[row.status] || "Requested";
    const payment = paymentByBooking.get(row.booking_id);
    const quotedPrice = Number(row.quoted_price_pkr) || 0;
    const amount = payment ? Number(payment.amount_pkr) || quotedPrice : 0;
    const year = bookedAt.getFullYear();

    const booking = new Booking({
      trackingNumber: `SH-${year}-${String(100 + i).padStart(4, "0")}`,
      customer: customer._id,
      provider: provider.user._id,
      providerProfile: provider.profile._id,
      service: service._id,
      category: service.category,
      serviceName: service.name,
      area: row.area || (provider.profile.areasServed?.[0] ?? "Karachi"),
      address: `${row.area || "Karachi"}, Karachi`,
      notes: "",
      scheduledFor,
      status,
      statusHistory: buildHistory(status, customer._id, provider.user._id, bookedAt, scheduledFor),
      quotedPrice,
      finalPrice: payment ? amount : 0,
      paymentStatus: payment ? "paid" : "unpaid",
      channel: ["App", "Web", "AI Assistant"].includes(row.channel) ? row.channel : "Web",
      createdAt: bookedAt,
      updatedAt: bookedAt,
    });
    bookingDocs.push(booking);
    packBookingInfo.set(row.booking_id, {
      _id: booking._id,
      customer: customer._id,
      provider: provider.user._id,
    });
  }

  await Booking.insertMany(bookingDocs);
  const currentYear = new Date().getFullYear();
  await Counter.findOneAndUpdate(
    { _id: `booking-${currentYear}` },
    { $set: { seq: Math.max(9000, counter) } },
    { upsert: true }
  );
  log(`[seed] bookings: ${bookingDocs.length}`);

  // ---- Payments for demo completed bookings + imported pack payments ----
  let walletBalance = demoCustomer.walletBalance;
  for (const booking of paidBookingRefs) {
    const idempotencyKey = `seed-${booking.trackingNumber}`;
    const payment = await Payment.create({
      booking: booking._id,
      customer: demoCustomer._id,
      amount: booking.finalPrice,
      method: "Wallet",
      idempotencyKey,
      receiptNumber: `RC-SEED-${booking.trackingNumber.slice(-4)}`,
      paidAt: new Date(),
    });
    walletBalance -= booking.finalPrice;
    await WalletTransaction.create({
      user: demoCustomer._id,
      type: "debit",
      amount: booking.finalPrice,
      balanceAfter: walletBalance,
      reason: `Payment for ${booking.trackingNumber}`,
      booking: booking._id,
      payment: payment._id,
    });
  }
  await User.updateOne({ _id: demoCustomer._id }, { walletBalance: Math.max(0, walletBalance) });

  const packPaymentDocs = packPayments
    .map((p) => {
      const info = packBookingInfo.get(p.booking_id);
      if (!info) return null;
      const paidAt = parsePkt(p.paid_at);
      return {
        booking: info._id,
        customer: info.customer,
        amount: Number(p.amount_pkr) || 0,
        method: mapMethod(p.method),
        status: "success",
        flagged: String(p.is_flagged_fraud) === "1",
        idempotencyKey: `pack-${p.payment_id}`,
        receiptNumber: `RC-${p.payment_id}`,
        paidAt,
        createdAt: paidAt,
        updatedAt: paidAt,
      };
    })
    .filter(Boolean);
  if (packPaymentDocs.length) await Payment.insertMany(packPaymentDocs);
  log(`[seed] payments: ${paidBookingRefs.length + packPaymentDocs.length}`);

  // ---- Reviews: demo + full data pack, then aggregate provider ratings ----
  const demoReviewComments = [
    { rating: 5, comment: "Zabardast service, time par aaye. Highly recommended!" },
    { rating: 4, comment: "Work was completed well, slightly delayed but professional." },
  ];
  const completed = bookingDocs.filter((b) => b.status === "Completed").slice(0, 2);
  let demoReviewCount = 0;
  for (let i = 0; i < Math.min(completed.length, demoReviewComments.length); i += 1) {
    const booking = completed[i];
    await Review.create({
      booking: booking._id,
      customer: booking.customer,
      provider: booking.provider,
      rating: demoReviewComments[i].rating,
      comment: demoReviewComments[i].comment,
    });
    demoReviewCount += 1;
  }

  const packReviewDocs = readCsv("reviews.csv")
    .map((r) => {
      const info = packBookingInfo.get(r.booking_id);
      if (!info) return null;
      const reviewedAt = parsePkt(`${r.reviewed_at} 12:00:00`);
      return {
        booking: info._id,
        customer: info.customer,
        provider: info.provider,
        rating: Number(r.rating) || 5,
        comment: r.comment || "",
        createdAt: reviewedAt,
        updatedAt: reviewedAt,
      };
    })
    .filter(Boolean);
  if (packReviewDocs.length) await Review.insertMany(packReviewDocs);
  log(`[seed] reviews: ${demoReviewCount + packReviewDocs.length}`);

  // Recompute rating aggregates from real reviews only.
  const ratingRows = await Review.aggregate([
    { $group: { _id: "$provider", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const ratingByUser = new Map(ratingRows.map((r) => [r._id.toString(), r]));
  await Provider.bulkWrite(
    profileDocs.map((p) => {
      const agg = ratingByUser.get(p.user.toString());
      return {
        updateOne: {
          filter: { _id: p._id },
          update: {
            ratingAvg: agg ? Number(agg.avg.toFixed(2)) : 0,
            ratingCount: agg ? agg.count : 0,
          },
        },
      };
    })
  );

  // ---- A few notifications so the unread badge has content ----
  await Notification.insertMany([
    {
      user: demoProvider._id,
      title: "New job request",
      message: `${demoCustomer.name} requested ${bookingDocs[0].serviceName} (${bookingDocs[0].trackingNumber}).`,
      type: "new_job",
      booking: bookingDocs[0]._id,
      read: false,
    },
    {
      user: demoCustomer._id,
      title: `Booking ${bookingDocs[2].trackingNumber} On the way`,
      message: "Your provider is on the way.",
      type: "booking_status",
      booking: bookingDocs[2]._id,
      read: false,
    },
    {
      user: demoAdmin._id,
      title: "Marketplace ready",
      message: "Demo data seeded: bookings, payments, providers and reviews are available.",
      type: "system",
      read: false,
    },
  ]);

  log("\n[seed] Demo accounts:");
  log(`  Customer : ${config.seed.customerEmail} / ${config.seed.customerPassword}  (wallet PKR ${Math.max(0, walletBalance)})`);
  log(`  Provider : ${config.seed.providerEmail} / ${config.seed.providerPassword}`);
  log(`  Admin    : ${config.seed.adminEmail} / ${config.seed.adminPassword}`);
  log(`  Imported customer (first): ${customerRows[0]?.email} / ${config.seed.customerPassword}`);
  log(`  Imported provider (first): ${providerEmail(providerRows[0]?.provider_id)} / ${config.seed.providerPassword}`);

  return {
    services: serviceDocs.length,
    users: insertedUsers.length,
    providers: profileDocs.length,
    bookings: bookingDocs.length,
    payments: paidBookingRefs.length + packPaymentDocs.length,
    reviews: demoReviewCount + packReviewDocs.length,
    availability: availabilityToInsert.length,
  };
}

if (require.main === module) {
  const { connectDB, disconnectDB } = require("../config/db");
  (async () => {
    try {
      await connectDB();
      await seedDatabase({ reset: true });
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error("[seed] failed:", err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };

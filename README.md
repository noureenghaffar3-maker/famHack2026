# Sahulat — one app for everyday services

Sahulat is a secure, full-stack **MERN** marketplace for household and health services in Karachi. Customers book verified providers, track every job through an append-only status lifecycle, and pay from a simulated wallet. Providers manage incoming jobs and availability, and admins verify providers and monitor the marketplace.

> Built for **FemHack 2026 — Modern Web & App Development (MWAD-F, Batch 18)** using the provided synthetic **Sahulat Data Pack**.

> **Note on real-time:** this implementation intentionally **does not use Socket.IO** (per the team's constraint "use only MERN"). Live behaviour is delivered with **authenticated REST polling** and **persisted notifications in MongoDB** (unread count + mark-as-read), which covers the same user-visible outcome without a socket server.

---

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, React Router, Context API, Axios, React Hook Form, qrcode.react |
| Backend | Node.js + Express, JWT, bcrypt (bcryptjs), Multer (+ optional Cloudinary), PDFKit, express-rate-limit, Helmet |
| Database | MongoDB + Mongoose |
| Tooling | Postman collection, Git |

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["React SPA (Vite + Tailwind)"]
    UI["Pages / Components"]
    CTX["Auth Context (JWT)"]
    AX["Axios API client"]
    POLL["Polling (5-15s)"]
  end

  subgraph API["Express REST API"]
    AUTH["Auth + RBAC middleware"]
    R["Routes / Controllers"]
    UP["Multer uploads"]
  end

  subgraph Data["Persistence"]
    DB[("MongoDB / Mongoose")]
    FS["/uploads (local) or Cloudinary"]
  end

  UI --> CTX --> AX --> AUTH --> R
  POLL --> AX
  R --> DB
  R --> UP --> FS
```

```
Browser  ──HTTPS/JSON──▶  Express (JWT + RBAC + ownership)  ──▶  MongoDB
   ▲                              │
   └──── polling (status/notifs) ─┘        uploads ─▶ disk / Cloudinary
```

---

## Features (mapped to the task paper)

1. **Auth & RBAC** — JWT login, bcrypt password hashing, roles `customer / provider / admin`. Admin sign-up requires an invite code. Every protected route checks role and ownership on the server.
2. **Provider management** — Providers apply with documents (Multer; optional Cloudinary). Admins verify/reject. Verified badge shown to customers.
3. **Booking lifecycle** — Tracking numbers `SH-2026-0001`. Statuses `Requested → Accepted → On the way → In Progress → Completed` (and `Cancelled`). Full **append-only** status history.
4. **Live updates & notifications** — JWT-scoped REST polling for live booking status; notifications stored in MongoDB with unread count and mark-as-read (no Socket.IO).
5. **Simulated wallet payment** — Pay from wallet balance with **idempotency** (unique index + atomic balance debit; retries never double-charge). Receipt page per booking.
6. **Admin dashboard** — Bookings by status, category and area; simulated revenue; search, filters, pagination; **CSV and PDF export** of reports (respecting the active filters).
7. **Stretch** — QR code on each receipt opening a limited public tracking page; reviews with rating aggregation; CSV / PDF export of reports; provider availability calendar with slot-conflict prevention; public receipt verification.

---

## Project structure

```
fam hack 2026/
├─ client/                 # React + Vite + Tailwind SPA
│  └─ src/
│     ├─ api/              # Axios instance + interceptors
│     ├─ context/          # Auth context
│     ├─ components/       # Navbar, ProtectedRoute, StatusBadge...
│     ├─ pages/            # Landing, auth, customer, provider, admin...
│     └─ utils/            # formatting helpers
├─ server/                 # Express + Mongoose API
│  ├─ data/                # Sahulat Data Pack (services, providers)
│  └─ src/
│     ├─ config/           # env + db (in-memory fallback for dev)
│     ├─ controllers/      # auth, providers, bookings, payments...
│     ├─ middleware/        # auth/RBAC, uploads, errors
│     ├─ models/           # User, Provider, Booking, Payment...
│     ├─ routes/           # REST routes
│     └─ seed/             # data-pack seeder + demo accounts
├─ postman/                # Sahulat API collection
├─ .env.example
└─ README.md
```

---

## Getting started

### 1. Prerequisites
- Node.js 18+ (tested on Node 20)
- MongoDB (optional). If `MONGODB_URI` is empty in development, the server automatically starts an **in-memory MongoDB** and seeds demo data on boot — perfect for a quick demo. Use MongoDB Atlas or a local `mongod` for persistence.

### 2. Install
```bash
npm run install:all
```
(or install each folder: `npm install`, `npm --prefix server install`, `npm --prefix client install`)

### 3. Configure
Copy the example env files:
```bash
copy server\.env.example server\.env        # Windows
copy client\.env.example client\.env
```
Adjust `server/.env` as needed. The defaults work out of the box.

### 4. Run
```bash
npm run dev          # starts API (5000) + client (5173) together
```
- Frontend: http://localhost:5173
- API: http://localhost:5000/api/health

If you use a persistent database, seed it explicitly:
```bash
npm run seed         # resets and seeds data pack + demo accounts
```

### Windows one-command stack (MongoDB + API + client)
On this machine a local `mongod` is used with data stored in `.mongo-data/`:
```bash
npm run start:all    # starts mongod, API and Vite, then opens the browser
npm run stop:all     # stops all three
```
If MongoDB isn't available, set `MONGODB_URI` in `server/.env` to an Atlas URI instead.

### 5. Demo accounts (synthetic)
| Role | Email | Password |
|---|---|---|
| Customer | `customer@sahulat.pk` | `Customer@123` |
| Provider | `provider@sahulat.pk` | `Provider@123` |
| Admin | `admin@sahulat.pk` | `Admin@123` |

New customers receive a simulated **PKR 25,000** wallet. Imported customer logins look like `areeba.memon1@example.pk` / `Customer@123`; imported provider logins look like `p0001@sahulat.pk` / `Provider@123` (all 1,200 pack customers and 180 pack providers).

Admin invite code: `SAHULAT-ADMIN-2026` (set in `server/.env`).

---

## API overview

Base URL: `http://localhost:5000/api`

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | public (customer/provider) |
| POST | `/auth/login` | public |
| POST | `/auth/admin/register` | invite code |
| GET | `/auth/me` | authenticated |
| GET | `/services` | public |
| GET | `/providers` | public (verified only) |
| POST | `/providers/apply` | provider (multipart) |
| GET | `/providers/me` | provider |
| GET | `/providers/:id/availability` | public |
| POST | `/availability` | provider |
| POST | `/bookings` | customer |
| GET | `/bookings` | scoped by role |
| GET | `/bookings/:id` | owner/provider/admin |
| GET | `/bookings/:id/history` | owner/provider/admin |
| PATCH | `/bookings/:id/status` | provider/admin |
| POST | `/bookings/:id/cancel` | owner/provider/admin |
| GET | `/wallet` | authenticated |
| POST | `/wallet/topup` | authenticated (simulated) |
| POST | `/payments/pay` | customer (idempotent) |
| GET | `/payments/:id/receipt` | owner/admin |
| GET | `/notifications` | authenticated |
| POST | `/reviews` | customer (completed booking) |
| GET | `/admin/stats` | admin |
| GET | `/admin/bookings` | admin (search/filter/paginate) |
| GET | `/admin/reports/bookings.csv` | admin |
| GET | `/admin/reports/bookings.pdf` | admin |
| GET | `/admin/providers` | admin |
| PATCH | `/admin/providers/:id/verify` | admin |
| GET | `/track/:trackingNumber` | public (limited) |

A ready-to-import **Postman collection** is in [`postman/Sahulat.postman_collection.json`](postman/Sahulat.postman_collection.json). Set `baseUrl` (default `http://localhost:5000/api`); login requests auto-store the JWT.

---

## Security model

- **Passwords**: bcrypt hashing (salt rounds 10), never returned by the API (`select: false`).
- **JWT**: signed with `JWT_SECRET`, verified by `protect` middleware on every private route.
- **RBAC**: `authorize(...roles)` guards each route; ownership is re-checked in controllers (customers only see their bookings, providers only their assigned jobs).
- **Admin creation**: gated by an invite code; the code is server-side only.
- **Append-only history**: booking status history can only be pushed to, never edited or deleted by the API.
- **Wallet idempotency**: unique `(customer, idempotencyKey)` index + unique `booking` index + atomic `$gte` balance debit; duplicate inserts roll back the debit.
- **Uploads**: MIME + size limits via Multer; served from `/uploads` (or Cloudinary when configured).
- **Rate limiting** on `/api/auth` to slow brute force.
- **No secrets committed** — use `.env` (git-ignored); `.env.example` documents variables.

---

## Data pack usage

The seeder imports the **entire clean Sahulat Data Pack** from `server/data/`:

| File | Imported as |
|---|---|
| `services.csv` | 17 services |
| `providers.json` / `providers.csv` | 180 providers + provider logins `p0001@sahulat.pk` … |
| `customers.csv` | 1,200 customers + logins (first: `areeba.memon1@example.pk`) |
| `bookings.csv` | 8,073 historical bookings (statuses mapped: `Pending → Requested`, `No-show → Cancelled`) |
| `payments.csv` | 5,088 payments (methods preserved; `Sahulat Wallet → Wallet`) |
| `reviews.csv` | 2,274 reviews; provider rating aggregates recomputed from real reviews |
| `provider_availability.csv` | 3,166 availability slots (deduplicated, unique constraints enforced) |
| `sahulat_policies_faq.md` | kept as the reference policy document |
| `bookings_lookup.xlsx`, `customer_requests.xlsx` | kept as reference lookups (not imported) |

The 3 demo accounts and their 8 demo bookings are layered on top for the live demo. The `messy/` files were reviewed to understand planted issues (duplicates, spelling variants, mixed dates, text amounts, etc.) but are not imported — the platform consumes the `clean/` versions.

---

## Known limitations / honest notes

- **No Socket.IO** by explicit team decision; "live" updates use polling. A socket layer could be added later without changing data models.
- **No real payments** — the Sahulat Wallet is simulated; top-ups are fake and there is no gateway integration.
- **Cloudinary is optional** — local disk storage is the default so the demo runs with zero external credentials.
- **In-memory DB fallback** is for development/demo only; data resets on restart.
- Some seeded providers use placeholder document URLs; uploads made through the app are real files under `server/uploads`.
- The `messy/` data-cleaning exercise was out of scope for this build.

---

## AI tools declaration

AI coding assistance was used to help scaffold and implement this project. Per the event rules, the team must be able to explain every line submitted.

---

## Scripts

| Command | Description |
|---|---|
| `npm run install:all` | Install root, server and client dependencies |
| `npm run dev` | Run API + client concurrently |
| `npm run server` | Run API only |
| `npm run client` | Run client only |
| `npm run seed` | Reset and seed the database |
| `npm run build` | Build the production client |

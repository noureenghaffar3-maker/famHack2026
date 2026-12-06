import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import { homeFor, pkr } from "../utils/format";
import Icon from "../components/Icon";
import CategoryIcon from "../components/CategoryIcon";

const STEPS = [
  {
    title: "Pick a service",
    text: "Choose from home, health, bills or education services with clear price ranges.",
    icon: "search",
  },
  {
    title: "Choose a verified provider",
    text: "Compare ratings, served areas and experience. Every provider is admin-verified.",
    icon: "shield",
  },
  {
    title: "Track & pay",
    text: "Follow each status update, then pay safely from your wallet.",
    icon: "wallet",
  },
];

const FEATURES = [
  { title: "Admin-verified providers", text: "Documents reviewed before anyone appears in search.", icon: "shield" },
  { title: "Live job tracking", text: "Requested to completed with a full, tamper-proof history.", icon: "activity" },
  { title: "Secure wallet", text: "Idempotent payments so a retry never double-charges you.", icon: "wallet" },
  { title: "Transparent pricing", text: "Clear min-max ranges in PKR before you book.", icon: "receipt" },
];

const DEMOS = [
  { role: "Customer", email: "customer@sahulat.pk", password: "Customer@123", icon: "user", tone: "bg-sahulat-green/10 text-sahulat-greenDark" },
  { role: "Provider", email: "provider@sahulat.pk", password: "Provider@123", icon: "tools", tone: "bg-sahulat-blue/10 text-sahulat-blue" },
  { role: "Admin", email: "admin@sahulat.pk", password: "Admin@123", icon: "shield", tone: "bg-slate-100 text-slate-600" },
];

export default function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState([]);

  useEffect(() => {
    api
      .get("/services")
      .then(({ data }) => setServices(data.services || []))
      .catch(() => setServices([]));
  }, []);

  const categories = useMemo(() => [...new Set(services.map((s) => s.category))], [services]);
  const featured = services.slice(0, 6);

  return (
    <div className="overflow-hidden">
      {/* Hero */}
      <section className="border-b border-slate-900/5 bg-gradient-to-b from-sahulat-cream/40 via-white to-slate-50">
        <div className="container-page grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-sahulat-ink sm:text-5xl">
              Book trusted services across Karachi
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              AC repair, electricians, doctors, tutors and bill payments in one app. Track every job
              and pay safely from your wallet.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? homeFor(user.role) : "/register"} className="btn-primary">
                {user ? "Go to dashboard" : "Create an account"}
                <Icon name="arrowRight" size={18} />
              </Link>
              <Link to="/track" className="btn-outline">
                <Icon name="search" size={18} />
                Track a booking
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <Icon name="shield" size={16} className="text-sahulat-green" />
                Verified providers
              </span>
              <span className="flex items-center gap-1.5">
                <Icon name="mapPin" size={16} className="text-sahulat-green" />
                Karachi wide
              </span>
              <span className="flex items-center gap-1.5">
                <Icon name="wallet" size={16} className="text-sahulat-green" />
                Wallet secured
              </span>
            </div>

            <div className="mt-8 grid max-w-md grid-cols-3 gap-3">
              {[
                { k: `${services.length || 17}`, v: "Services" },
                { k: "40+", v: "Providers" },
                { k: "4", v: "Categories" },
              ].map((s) => (
                <div key={s.v} className="rounded-2xl border border-slate-200 bg-white p-3 text-center">
                  <p className="font-display text-xl font-extrabold text-sahulat-ink">{s.k}</p>
                  <p className="text-[11px] font-medium text-slate-500">{s.v}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Popular services */}
          <div className="card p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
                  Popular services
                </p>
                <p className="mt-0.5 font-display text-lg font-bold text-sahulat-ink">
                  Book in a few taps
                </p>
              </div>
              <Link to="/book" className="text-xs font-semibold text-sahulat-green hover:underline">
                View all
              </Link>
            </div>

            <div className="mt-4 space-y-1">
              {services.slice(0, 5).map((s) => (
                <Link
                  key={s._id}
                  to={`/book?service=${s._id}`}
                  className="flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <CategoryIcon category={s.category} size={17} tile={false} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-sahulat-ink">{s.name}</p>
                      <p className="text-[11px] text-slate-500">{s.category}</p>
                    </div>
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-sahulat-greenDark">
                    {pkr(s.minPrice)}+
                    <Icon name="chevronRight" size={14} />
                  </span>
                </Link>
              ))}
              {services.length === 0 && (
                <p className="py-8 text-center text-sm text-slate-400">Loading services...</p>
              )}
            </div>

            <Link
              to="/book"
              className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-sahulat-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Browse all services
              <Icon name="arrowRight" size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="container-page py-12 lg:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
              Browse by category
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Verified providers, transparent price ranges, one-tap booking.
            </p>
          </div>
          <Link to="/book" className="btn-outline">
            See all services
            <Icon name="arrowRight" size={17} />
          </Link>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const items = services.filter((s) => s.category === cat);
            return (
              <div key={cat} className="card card-hover p-5">
                <Link to={`/book?category=${encodeURIComponent(cat)}`} className="group block">
                  <CategoryIcon category={cat} />
                  <h3 className="mt-4 font-display text-lg font-bold text-sahulat-ink transition group-hover:text-sahulat-greenDark">
                    {cat}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                    {items.length} services available
                  </p>
                </Link>
                <ul className="mt-3 space-y-1">
                  {items.slice(0, 3).map((s) => (
                    <li key={s._id}>
                      <Link
                        to={`/book?service=${s._id}`}
                        className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-600 transition hover:bg-sahulat-green/5 hover:text-sahulat-greenDark"
                      >
                        <span className="truncate">{s.name}</span>
                        <span className="shrink-0 text-xs text-slate-400">{pkr(s.minPrice)}+</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  to={`/book?category=${encodeURIComponent(cat)}`}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-sahulat-green hover:underline"
                >
                  Browse all {cat}
                  <Icon name="arrowRight" size={14} />
                </Link>
              </div>
            );
          })}
          {categories.length === 0 && (
            <p className="col-span-full py-8 text-center text-sm text-slate-400">Loading services...</p>
          )}
        </div>
      </section>

      {/* Featured services */}
      <section className="border-y border-slate-900/5 bg-white/60 py-12 lg:py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
                Popular services
              </h2>
              <p className="mt-1 text-sm text-slate-500">The services customers book most.</p>
            </div>
            <Link to="/book" className="link-subtle inline-flex items-center gap-1 text-sm">
              View all <Icon name="chevronRight" size={15} />
            </Link>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s) => (
              <Link
                key={s._id}
                to={`/book?service=${s._id}`}
                className="card card-hover group flex flex-col p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <CategoryIcon category={s.category} size={20} />
                  <span className="badge bg-slate-100 text-slate-500">{s.category}</span>
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-sahulat-ink group-hover:text-sahulat-greenDark">
                  {s.name}
                </h3>
                <div className="mt-auto flex items-end justify-between pt-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      Starting from
                    </p>
                    <p className="font-display text-lg font-extrabold text-sahulat-greenDark">
                      {pkr(s.minPrice)}
                    </p>
                  </div>
                  <span className="grid h-9 w-9 place-items-center rounded-xl bg-sahulat-green/10 text-sahulat-greenDark transition group-hover:bg-sahulat-green group-hover:text-white">
                    <Icon name="arrowRight" size={17} />
                  </span>
                </div>
              </Link>
            ))}
            {featured.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-slate-400">Loading services...</p>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container-page py-12 lg:py-16">
        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
            How Sahulat works
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
            From booking to payment in three clear steps, with live updates the whole way.
          </p>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => (
            <div key={s.title} className="card p-6">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sahulat-green/10 text-sahulat-greenDark">
                <Icon name={s.icon} size={23} />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-sahulat-ink">{s.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why us */}
      <section className="border-y border-slate-900/5 bg-white/60 py-12 lg:py-16">
        <div className="container-page grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
              Built for trust and safety
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Every provider is reviewed by an admin. Every booking has an append-only timeline.
              Every payment is idempotent, so retries never double-charge.
            </p>
            <Link to="/register" className="btn-primary mt-6">
              Get started free
              <Icon name="arrowRight" size={18} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <div key={f.title} className="card p-5">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-sahulat-green/10 text-sahulat-greenDark">
                  <Icon name={f.icon} size={21} />
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-sahulat-ink">{f.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Demo accounts */}
      <section className="container-page py-12 lg:py-16">
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 bg-slate-50 px-5 py-5 sm:px-6">
            <h2 className="font-display text-xl font-extrabold text-sahulat-ink">Try the live demo</h2>
            <p className="mt-1 text-sm text-slate-500">
              Seeded accounts for each role. Passwords are for this synthetic demo only.
            </p>
          </div>
          <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-3">
            {DEMOS.map((d) => (
              <div key={d.role} className="rounded-2xl border border-slate-100 bg-white p-5">
                <div className="flex items-center gap-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-xl ${d.tone}`}>
                    <Icon name={d.icon} size={20} />
                  </span>
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{d.role}</p>
                </div>
                <p className="mt-3 text-sm font-semibold text-sahulat-ink">{d.email}</p>
                <p className="text-sm text-slate-500">{d.password}</p>
                <button
                  className="btn-outline btn-sm mt-4 w-full"
                  onClick={() =>
                    navigate("/login", { state: { prefill: { email: d.email, password: d.password } } })
                  }
                >
                  Use this account
                  <Icon name="arrowRight" size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page pb-16">
        <div className="card px-6 py-10 text-center sm:px-12">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-sahulat-ink sm:text-3xl">
            Ready to book your first service?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-500">
            Join as a customer to book, or as a provider to grow your business.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={user ? homeFor(user.role) : "/register"} className="btn-primary">
              {user ? "Open dashboard" : "Create your account"}
              <Icon name="arrowRight" size={17} />
            </Link>
            <Link to="/track" className="btn-outline">
              Track a booking
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

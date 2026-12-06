import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { apiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import CategoryIcon from "../components/CategoryIcon";
import { fmtDateTime, pkr } from "../utils/format";

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [svc, bk] = await Promise.all([
        api.get("/services"),
        api.get("/bookings", { params: { limit: 50 } }),
      ]);
      setServices(svc.data.services || []);
      setBookings(bk.data.bookings || []);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(async () => {
      try {
        const { data } = await api.get("/bookings", { params: { limit: 50 } });
        setBookings(data.bookings || []);
      } catch {
        /* ignore */
      }
    }, 15000);
    return () => clearInterval(id);
  }, []);

  const active = useMemo(
    () => bookings.filter((b) => !["Completed", "Cancelled"].includes(b.status)),
    [bookings]
  );
  const completed = useMemo(() => bookings.filter((b) => b.status === "Completed"), [bookings]);
  const categories = useMemo(() => [...new Set(services.map((s) => s.category))], [services]);

  if (loading) return <Spinner />;

  const stats = [
    {
      label: "Wallet balance",
      value: pkr(user.walletBalance),
      icon: "wallet",
      tone: "bg-sahulat-green/10 text-sahulat-greenDark",
      hint: "Manage wallet",
      to: "/wallet",
    },
    {
      label: "Active bookings",
      value: active.length,
      icon: "activity",
      tone: "bg-sahulat-blue/10 text-sahulat-blue",
      hint: "In progress or awaiting",
    },
    {
      label: "Completed",
      value: completed.length,
      icon: "check",
      tone: "bg-emerald-100 text-emerald-600",
      hint: "All time jobs done",
    },
    {
      label: "Your area",
      value: user.area || "Karachi",
      icon: "mapPin",
      tone: "bg-sahulat-gold/15 text-sahulat-gold",
      hint: user.preferredLanguage,
    },
  ];

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Customer dashboard</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
            Salam, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500">Here is what&apos;s happening with your services.</p>
        </div>
        <Link to="/book" className="btn-primary">
          <Icon name="plus" size={17} />
          Book a service
        </Link>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const inner = (
            <>
              <div className="flex items-start justify-between">
                <span className={`grid h-11 w-11 place-items-center rounded-2xl ${s.tone}`}>
                  <Icon name={s.icon} size={21} />
                </span>
                {s.to && (
                  <span className="grid h-8 w-8 place-items-center rounded-xl bg-slate-50 text-slate-400 transition group-hover:bg-sahulat-green group-hover:text-white">
                    <Icon name="arrowRight" size={15} />
                  </span>
                )}
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                {s.label}
              </p>
              <p className="mt-0.5 font-display text-2xl font-extrabold text-sahulat-ink">{s.value}</p>
              <p className="mt-1 text-xs text-slate-400">{s.hint}</p>
            </>
          );
          return s.to ? (
            <Link key={s.label} to={s.to} className="card card-hover group p-5">
              {inner}
            </Link>
          ) : (
            <div key={s.label} className="card p-5">
              {inner}
            </div>
          );
        })}
      </div>

      <section className="mt-8">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-sahulat-ink">Recent bookings</h2>
            <p className="text-sm text-slate-500">Tap any booking to see live status.</p>
          </div>
          <Link to="/book" className="link-subtle inline-flex items-center gap-1 text-sm">
            New booking <Icon name="chevronRight" size={15} />
          </Link>
        </div>
        <div className="mt-3 card divide-y divide-slate-100 overflow-hidden">
          {bookings.slice(0, 6).map((b) => (
            <Link
              key={b.id}
              to={`/bookings/${b.id}`}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 transition hover:bg-sahulat-green/5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CategoryIcon category={b.category} size={20} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-sahulat-ink">{b.serviceName}</p>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {b.trackingNumber} &middot; {fmtDateTime(b.scheduledFor)} &middot; {b.area}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-right">
                <div>
                  <p className="text-sm font-semibold text-sahulat-ink">
                    {pkr(b.finalPrice || b.quotedPrice)}
                  </p>
                  <p className="text-xs text-slate-400">{b.provider?.name || "Provider"}</p>
                </div>
                <Icon name="chevronRight" size={18} className="text-slate-300" />
              </div>
            </Link>
          ))}
          {bookings.length === 0 && (
            <div className="px-5 py-12 text-center">
              <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                <Icon name="calendar" size={26} />
              </span>
              <p className="mt-3 text-sm text-slate-500">No bookings yet.</p>
              <Link to="/book" className="btn-primary btn-sm mt-3">
                Book your first service
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-xl font-bold text-sahulat-ink">Services you can book</h2>
          <Link to="/book" className="link-subtle inline-flex items-center gap-1 text-sm">
            All services <Icon name="chevronRight" size={15} />
          </Link>
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <div key={cat} className="card card-hover p-5">
              <Link to={`/book?category=${encodeURIComponent(cat)}`} className="group flex items-center gap-3">
                <CategoryIcon category={cat} size={20} />
                <div>
                  <h3 className="font-display text-base font-bold text-sahulat-ink group-hover:text-sahulat-greenDark">
                    {cat}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {services.filter((s) => s.category === cat).length} services
                  </p>
                </div>
              </Link>
              <ul className="mt-3 space-y-1">
                {services
                  .filter((s) => s.category === cat)
                  .slice(0, 4)
                  .map((s) => (
                    <li key={s._id}>
                      <Link
                        to={`/book?service=${s._id}`}
                        className="flex items-center justify-between rounded-lg px-2 py-1.5 text-sm text-slate-600 transition hover:bg-sahulat-green/5 hover:text-sahulat-greenDark"
                      >
                        <span className="truncate">{s.name}</span>
                        <span className="shrink-0 text-xs text-slate-400">{pkr(s.minPrice)}+</span>
                      </Link>
                    </li>
                  ))}
              </ul>
              <Link
                to={`/book?category=${encodeURIComponent(cat)}`}
                className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-sahulat-green hover:underline"
              >
                All {cat} <Icon name="arrowRight" size={13} />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api, { apiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import CategoryIcon from "../components/CategoryIcon";
import { fmtDateTime, pkr } from "../utils/format";

const NEXT_ACTION = {
  Requested: { label: "Accept job", status: "Accepted" },
  Accepted: { label: "Start heading there", status: "On the way" },
  "On the way": { label: "Start work", status: "In Progress" },
  "In Progress": { label: "Mark completed", status: "Completed" },
};

function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function ProviderDashboard() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [bookings, setBookings] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadBookings = useCallback(async () => {
    try {
      const { data } = await api.get("/bookings", { params: { limit: 50 } });
      setBookings(data.bookings || []);
    } catch (err) {
      setError(apiError(err));
    }
  }, []);

  const loadSlots = useCallback(async (profileId) => {
    try {
      const { data } = await api.get(`/providers/${profileId}/availability`);
      setSlots(data.slots || []);
    } catch {
      setSlots([]);
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        try {
          const { data } = await api.get("/providers/me");
          setProfile(data.profile);
          await loadSlots(data.profile.id);
        } catch {
          setProfile(null);
        }
        await loadBookings();
      } finally {
        setProfileLoaded(true);
        setLoading(false);
      }
    })();
    const timer = setInterval(loadBookings, 10000);
    return () => clearInterval(timer);
  }, [loadBookings, loadSlots]);

  const stats = useMemo(() => {
    const requests = bookings.filter((b) => b.status === "Requested");
    const active = bookings.filter((b) => ["Accepted", "On the way", "In Progress"].includes(b.status));
    const completed = bookings.filter((b) => b.status === "Completed");
    const earnings = completed.reduce((sum, b) => sum + (b.finalPrice || b.quotedPrice || 0), 0);
    return { requests, active, completed, earnings };
  }, [bookings]);

  const advance = async (bookingId, status) => {
    setBusyId(bookingId);
    setError("");
    try {
      await api.patch(`/bookings/${bookingId}/status`, { status });
      await loadBookings();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  const addSlot = async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    try {
      await api.post("/availability", {
        slots: [{ date: form.get("date"), slot: form.get("slot") }],
      });
      e.target.reset();
      await loadSlots(profile.id);
    } catch (err) {
      setError(apiError(err));
    }
  };

  const removeSlot = async (slotId) => {
    try {
      await api.delete(`/availability/${slotId}`);
      await loadSlots(profile.id);
    } catch (err) {
      setError(apiError(err));
    }
  };

  if (loading) return <Spinner />;

  if (!profileLoaded) return <Spinner />;

  if (!profile) {
    return (
      <div className="container-page max-w-xl py-12">
        <div className="card p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-sahulat-green/10 text-sahulat-greenDark">
            <Icon name="tools" size={28} />
          </span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-sahulat-ink">
            Become a provider
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Apply with your service details and documents to start receiving jobs.
          </p>
          <Link to="/provider/apply" className="btn-primary mt-5">
            Start application
            <Icon name="arrowRight" size={17} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="eyebrow">Provider dashboard</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
            {profile.service?.name || "Provider"} jobs
          </h1>
          <p className="text-sm text-slate-500">
            {profile.user?.name} &middot; {profile.area || profile.user?.area || "Karachi"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`badge ${
              profile.status === "verified"
                ? "bg-emerald-100 text-emerald-700"
                : profile.status === "pending"
                ? "bg-amber-100 text-amber-800"
                : "bg-rose-100 text-rose-700"
            }`}
          >
            {profile.status === "verified" ? (
              <>
                <Icon name="check" size={13} strokeWidth={2.6} /> Verified
              </>
            ) : (
              profile.status
            )}
          </span>
          {profile.status !== "verified" && (
            <Link to="/provider/apply" className="btn-outline btn-sm">
              Update application
            </Link>
          )}
        </div>
      </div>

      {profile.status === "rejected" && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Application rejected: {profile.rejectionReason}
        </div>
      )}
      {error && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="New requests" value={stats.requests.length} icon="bell" tone="bg-amber-100 text-amber-600" />
        <Stat label="Active jobs" value={stats.active.length} icon="activity" tone="bg-sahulat-blue/10 text-sahulat-blue" />
        <Stat label="Completed" value={stats.completed.length} icon="check" tone="bg-emerald-100 text-emerald-600" />
        <Stat
          label="Earnings (simulated)"
          value={pkr(stats.earnings)}
          icon="wallet"
          tone="bg-sahulat-green/10 text-sahulat-greenDark"
        />
      </div>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold text-sahulat-ink">Job inbox</h2>
        <p className="text-xs text-slate-500">Auto-refreshes every 10 seconds for new jobs.</p>
        <div className="mt-3 grid gap-3">
          {bookings.slice(0, 12).map((b) => {
            const action = NEXT_ACTION[b.status];
            return (
              <div
                key={b.id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4 transition hover:shadow-soft"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <CategoryIcon category={b.category} size={20} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/bookings/${b.id}`}
                        className="font-semibold text-sahulat-ink hover:text-sahulat-green"
                      >
                        {b.serviceName}
                      </Link>
                      <StatusBadge status={b.status} />
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-500">
                      {b.trackingNumber} &middot; {b.customer?.name} &middot; {fmtDateTime(b.scheduledFor)}
                    </p>
                    <p className="text-xs text-slate-400">
                      {b.area} &middot; {pkr(b.finalPrice || b.quotedPrice)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {action && (
                    <button
                      className="btn-primary btn-sm"
                      disabled={busyId === b.id}
                      onClick={() => advance(b.id, action.status)}
                    >
                      {action.label}
                    </button>
                  )}
                  <Link to={`/bookings/${b.id}`} className="btn-outline btn-sm">
                    Details
                  </Link>
                </div>
              </div>
            );
          })}
          {bookings.length === 0 && (
            <div className="card p-8 text-center text-sm text-slate-400">No jobs assigned yet.</div>
          )}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold text-sahulat-ink">Availability</h2>
        <p className="text-xs text-slate-500">
          Add bookable slots. Bookings automatically reserve matching slots (no conflicts).
        </p>
        <div className="mt-3 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <form onSubmit={addSlot} className="card space-y-3 p-5">
            <div>
              <label className="label">Date</label>
              <input type="date" name="date" min={tomorrow()} required className="input" defaultValue={tomorrow()} />
            </div>
            <div>
              <label className="label">Time slot</label>
              <select name="slot" className="input" defaultValue="10:00">
                {["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00"].map(
                  (t) => (
                    <option key={t}>{t}</option>
                  )
                )}
              </select>
            </div>
            <button type="submit" className="btn-primary w-full">
              Add slot
            </button>
          </form>

          <div className="card p-5">
            <div className="flex flex-wrap gap-2">
              {slots.map((s) => (
                <div
                  key={s.id}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                    s.isBooked
                      ? "border-slate-200 bg-slate-50 text-slate-400"
                      : "border-sahulat-green/40 text-sahulat-greenDark"
                  }`}
                >
                  <span>
                    {s.date.slice(5)} {s.slot} {s.isBooked ? "(booked)" : ""}
                  </span>
                  {!s.isBooked && (
                    <button
                      onClick={() => removeSlot(s.id)}
                      className="grid h-5 w-5 place-items-center rounded-md text-rose-500 transition hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Remove slot ${s.date} ${s.slot}`}
                    >
                      <Icon name="close" size={13} strokeWidth={2.4} />
                    </button>
                  )}
                </div>
              ))}
              {slots.length === 0 && (
                <p className="py-6 text-center text-sm text-slate-400">No availability added yet.</p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, icon, tone }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}>
          <Icon name={icon} size={21} />
        </span>
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-extrabold text-sahulat-ink">{value}</p>
    </div>
  );
}

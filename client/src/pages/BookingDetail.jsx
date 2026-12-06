import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api, { apiError } from "../api/client";
import { useAuth } from "../context/AuthContext";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import { fmtDateTime, pkr, STATUS_STEPS } from "../utils/format";

const NEXT_STATUS = {
  Requested: ["Accepted", "Cancelled"],
  Accepted: ["On the way", "Cancelled"],
  "On the way": ["In Progress", "Cancelled"],
  "In Progress": ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: [],
};

export default function BookingDetail() {
  const { id } = useParams();
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState({ rating: 5, comment: "" });
  const [reviewMsg, setReviewMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(`/bookings/${id}`);
      setBooking(data.booking);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [load]);

  const changeStatus = async (status) => {
    setActionError("");
    setBusy(true);
    try {
      await api.patch(`/bookings/${id}/status`, { status });
      await load();
    } catch (err) {
      setActionError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const cancelBooking = async () => {
    if (!window.confirm("Cancel this booking?")) return;
    setActionError("");
    setBusy(true);
    try {
      await api.post(`/bookings/${id}/cancel`, { reason: `Cancelled by ${user.role}` });
      await load();
    } catch (err) {
      setActionError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  const payWithWallet = async () => {
    setActionError("");
    setBusy(true);
    try {
      const key = `sahulat_idem_${id}`;
      let idem = localStorage.getItem(key);
      if (!idem) {
        idem = crypto.randomUUID ? crypto.randomUUID() : `idem-${Date.now()}-${Math.random()}`;
        localStorage.setItem(key, idem);
      }
      const { data } = await api.post("/payments/pay", { bookingId: id, idempotencyKey: idem });
      localStorage.removeItem(key);
      await refreshUser();
      navigate(`/receipt/${data.payment._id}`);
    } catch (err) {
      setActionError(apiError(err));
      setBusy(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    setReviewMsg("");
    try {
      await api.post("/reviews", {
        bookingId: id,
        rating: Number(review.rating),
        comment: review.comment,
      });
      setReviewMsg("Thanks! Your review was submitted.");
    } catch (err) {
      setReviewMsg(apiError(err));
    }
  };

  if (loading) return <Spinner />;
  if (error)
    return (
      <div className="container-page py-12">
        <div className="card p-8 text-center text-rose-700">{error}</div>
      </div>
    );
  if (!booking) return null;

  const currentIndex = STATUS_STEPS.indexOf(booking.status);
  const isActive = !["Completed", "Cancelled"].includes(booking.status);
  const isCustomer = user.role === "customer";
  const isAssignedProvider =
    user.role === "provider" && booking.provider?.id === user.id;
  const canAdvance = user.role === "admin" || isAssignedProvider;
  const transitions = canAdvance ? NEXT_STATUS[booking.status] || [] : [];
  const advanceOptions = transitions.filter((s) => s !== "Cancelled");
  const canCancel = isActive && (isCustomer || canAdvance);
  const canPay = isCustomer && booking.paymentStatus !== "paid" && booking.status !== "Cancelled";

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={user.role === "admin" ? "/admin" : user.role === "provider" ? "/provider" : "/customer"}
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-sahulat-green"
          >
            <Icon name="chevronRight" size={15} className="rotate-180" />
            Back
          </Link>
          <div className="mt-1 flex items-center gap-3">
            <h1 className="font-display text-2xl font-extrabold text-sahulat-ink">
              {booking.trackingNumber}
            </h1>
            <StatusBadge status={booking.status} />
          </div>
          <p className="text-sm text-slate-500">
            {booking.serviceName} &middot; {fmtDateTime(booking.scheduledFor)}
          </p>
        </div>
        <Link to={`/track/${booking.trackingNumber}`} className="btn-outline btn-sm">
          Public tracking
          <Icon name="arrowRight" size={15} />
        </Link>
      </div>

      {actionError && (
        <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{actionError}</div>
      )}

      {booking.status === "Cancelled" && (
        <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
          This booking was cancelled.
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Progress</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {STATUS_STEPS.map((step, i) => {
                const done = booking.status === "Cancelled" ? i === 0 : i <= currentIndex;
                return (
                  <div
                    key={step}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                      done ? "bg-sahulat-green text-white" : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    <span>{i + 1}</span>
                    {step}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Status history</h2>
            <ol className="mt-4 space-y-4">
              {booking.statusHistory?.map((h, i) => (
                <li key={i} className="relative border-l-2 border-slate-100 pl-4">
                  <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-sahulat-green" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-slate-800">{h.status}</p>
                    <p className="text-xs text-slate-400">{fmtDateTime(h.at)}</p>
                  </div>
                  <p className="text-xs text-slate-500">
                    By {h.byRole}
                    {h.note ? ` — ${h.note}` : ""}
                  </p>
                </li>
              ))}
            </ol>
            <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              Status history is append-only and cannot be edited after creation.
            </p>
          </div>

          {booking.status === "Completed" && isCustomer && (
            <div className="card p-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Rate this service</h2>
              {reviewMsg ? (
                <p className="mt-3 text-sm font-medium text-sahulat-greenDark">{reviewMsg}</p>
              ) : (
                <form onSubmit={submitReview} className="mt-3 space-y-3">
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        type="button"
                        key={n}
                        onClick={() => setReview((r) => ({ ...r, rating: n }))}
                        className={`grid h-10 w-10 place-items-center rounded-xl border text-sm font-bold ${
                          review.rating >= n
                            ? "border-amber-300 bg-amber-100 text-amber-700"
                            : "border-slate-200 text-slate-400"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows="2"
                    className="input"
                    placeholder="Share your experience (optional)"
                    value={review.comment}
                    onChange={(e) => setReview((r) => ({ ...r, comment: e.target.value }))}
                  />
                  <button type="submit" className="btn-primary btn-sm">
                    Submit review
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <Row label="Service" value={booking.serviceName} />
              <Row label="Category" value={booking.category} />
              <Row label="Tracking" value={booking.trackingNumber} />
              <Row label="Scheduled" value={fmtDateTime(booking.scheduledFor)} />
              <Row label="Area" value={booking.area} />
              <Row label="Address" value={booking.address} />
              {booking.notes && <Row label="Notes" value={booking.notes} />}
              <div className="flex justify-between border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Price</dt>
                <dd className="font-bold text-sahulat-greenDark">
                  {pkr(booking.finalPrice || booking.quotedPrice)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment</dt>
                <dd className="font-semibold capitalize text-slate-700">{booking.paymentStatus}</dd>
              </div>
            </dl>
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">
              {isCustomer ? "Your provider" : "Customer"}
            </h2>
            {isCustomer ? (
              <div className="mt-3">
                <p className="font-semibold text-slate-800">{booking.provider?.name}</p>
                <p className="text-sm text-slate-500">{booking.provider?.phone}</p>
                <p className="text-xs text-slate-400">{booking.provider?.area}, {booking.provider?.city}</p>
              </div>
            ) : (
              <div className="mt-3">
                <p className="font-semibold text-slate-800">{booking.customer?.name}</p>
                <p className="text-sm text-slate-500">{booking.customer?.phone}</p>
                <p className="text-xs text-slate-400">
                  {booking.customer?.area}, {booking.customer?.city}
                </p>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Actions</h2>
            <div className="mt-3 space-y-2">
              {canPay && (
                <button onClick={payWithWallet} className="btn-primary w-full" disabled={busy}>
                  {busy ? "Processing..." : `Pay ${pkr(booking.finalPrice || booking.quotedPrice)} from wallet`}
                </button>
              )}
              {booking.paymentStatus === "paid" && booking.payment && (
                <Link to={`/receipt/${booking.payment.id}`} className="btn-outline w-full">
                  View receipt
                </Link>
              )}
              {advanceOptions.map((s) => (
                <button key={s} onClick={() => changeStatus(s)} className="btn-blue w-full" disabled={busy}>
                  Mark as {s}
                </button>
              ))}
              {canCancel && (
                <button onClick={cancelBooking} className="btn-danger w-full" disabled={busy}>
                  Cancel booking
                </button>
              )}
              {!canPay && booking.paymentStatus === "paid" && !booking.payment && (
                <p className="text-xs text-slate-400">Paid from wallet.</p>
              )}
            </div>
            <p className="mt-3 text-[11px] text-slate-400">
              This page auto-refreshes every 5 seconds.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-700">{value}</dd>
    </div>
  );
}

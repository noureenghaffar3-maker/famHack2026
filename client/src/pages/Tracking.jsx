import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import { fmtDateTime, STATUS_STEPS } from "../utils/format";

export default function Tracking() {
  const { trackingNumber } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(trackingNumber || "");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(trackingNumber));
  const [error, setError] = useState("");

  const fetchTracking = useCallback(async (tn) => {
    setLoading(true);
    setError("");
    try {
      const { data: res } = await api.get(`/track/${tn}`);
      setData(res.tracking);
    } catch (err) {
      setData(null);
      setError(apiError(err, "Tracking number not found"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (trackingNumber) {
      setInput(trackingNumber);
      fetchTracking(trackingNumber);
    }
  }, [trackingNumber, fetchTracking]);

  const onSubmit = (e) => {
    e.preventDefault();
    const tn = input.trim().toUpperCase();
    if (tn) navigate(`/track/${tn}`);
  };

  const currentIndex = data ? STATUS_STEPS.indexOf(data.status) : -1;

  return (
    <div className="container-page max-w-2xl py-10">
      <div className="text-center">
        <h1 className="text-2xl font-extrabold text-sahulat-ink">Track a booking</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter your tracking number (for example SH-2026-0001) to see limited public status.
        </p>
      </div>

      <form onSubmit={onSubmit} className="mx-auto mt-5 flex max-w-md gap-2">
        <input
          className="input"
          placeholder="SH-2026-0001"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit" className="btn-primary">
          Track
        </button>
      </form>

      {loading && <Spinner />}

      {error && !loading && (
        <div className="mx-auto mt-6 max-w-md rounded-xl bg-rose-50 px-4 py-3 text-center text-sm text-rose-700">
          {error}
        </div>
      )}

      {data && !loading && (
        <div className="card mt-6 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-4">
            <div>
              <p className="font-mono text-sm font-bold text-sahulat-ink">{data.trackingNumber}</p>
              <p className="text-xs text-slate-500">
                {data.serviceName} &middot; {data.area}
              </p>
            </div>
            <StatusBadge status={data.status} />
          </div>

          <div className="p-5">
            <div className="flex flex-wrap gap-2">
              {STATUS_STEPS.map((step, i) => {
                const done = data.status === "Cancelled" ? i === 0 : i <= currentIndex;
                return (
                  <span
                    key={step}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      done ? "bg-sahulat-green text-white" : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {step}
                  </span>
                );
              })}
            </div>

            <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Scheduled</dt>
                <dd className="font-medium text-slate-700">{fmtDateTime(data.scheduledFor)}</dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Provider</dt>
                <dd className="font-medium text-slate-700">{data.providerFirstName || "-"}</dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-700">{data.category}</dd>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3 py-2">
                <dt className="text-slate-500">Booked</dt>
                <dd className="font-medium text-slate-700">{fmtDateTime(data.createdAt)}</dd>
              </div>
            </dl>

            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Timeline</p>
              <ol className="mt-3 space-y-3">
                {data.statusHistory?.map((h, i) => (
                  <li key={i} className="relative border-l-2 border-slate-100 pl-4 text-sm">
                    <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-sahulat-green" />
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-700">{h.status}</span>
                      <span className="text-xs text-slate-400">{fmtDateTime(h.at)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <p className="mt-5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Public tracking hides customer details, address and prices. Sign in for the full booking.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

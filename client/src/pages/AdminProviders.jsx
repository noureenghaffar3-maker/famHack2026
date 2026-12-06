import { useCallback, useEffect, useState } from "react";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import { fmtDate } from "../utils/format";

export default function AdminProviders() {
  const [status, setStatus] = useState("pending");
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/providers", { params: { status } });
      setProviders(data.providers || []);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (provider, decision) => {
    let reason = "";
    if (decision === "rejected") {
      reason = window.prompt("Reason for rejection (shown to the provider):", "Documents are not clear");
      if (reason === null) return;
    }
    setBusyId(provider.id);
    setError("");
    try {
      await api.patch(`/admin/providers/${provider.id}/verify`, { decision, reason });
      await load();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-sahulat-ink">Provider applications</h1>
          <p className="text-sm text-slate-500">
            Review documents and verify or reject providers. Only verified providers appear to customers.
          </p>
        </div>
        <div className="flex gap-2">
          {["pending", "rejected", "verified", "all"].map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize ${
                status === s ? "bg-sahulat-green text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

      {loading ? (
        <Spinner />
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {providers.map((p) => (
            <div key={p.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-bold text-slate-800">{p.user?.name}</p>
                  <p className="text-sm text-slate-500">
                    {p.service?.name || p.category} &middot; {p.yearsExperience} yrs
                  </p>
                  <p className="text-xs text-slate-400">
                    {p.user?.email} &middot; {p.user?.phone}
                  </p>
                </div>
                <span
                  className={`badge ${
                    p.status === "verified"
                      ? "bg-emerald-100 text-emerald-700"
                      : p.status === "rejected"
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <div className="mt-3 space-y-1 text-sm text-slate-600">
                <p>
                  <span className="text-slate-400">Areas:</span> {p.areasServed?.join(", ") || "-"}
                </p>
                <p>
                  <span className="text-slate-400">Applied:</span> {fmtDate(p.createdAt)}
                </p>
                <p>
                  <span className="text-slate-400">Rating:</span> {p.ratingAvg || 0} ({p.ratingCount})
                </p>
                {p.bio && <p className="text-slate-500">{p.bio}</p>}
              </div>

              <div className="mt-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Documents</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {(p.documents || []).map((d, i) => (
                    <a
                      key={i}
                      href={d.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-sahulat-blue hover:bg-slate-200"
                    >
                      {d.originalName || d.filename || `Document ${i + 1}`}
                    </a>
                  ))}
                  {(!p.documents || p.documents.length === 0) && (
                    <span className="text-xs text-slate-400">No documents</span>
                  )}
                </div>
              </div>

              {p.status === "rejected" && p.rejectionReason && (
                <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  Rejected: {p.rejectionReason}
                </p>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  className="btn-primary btn-sm"
                  disabled={busyId === p.id || p.status === "verified"}
                  onClick={() => decide(p, "verified")}
                >
                  {busyId === p.id ? "Saving..." : "Verify"}
                </button>
                <button
                  className="btn-danger btn-sm"
                  disabled={busyId === p.id || p.status === "rejected"}
                  onClick={() => decide(p, "rejected")}
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
          {providers.length === 0 && (
            <div className="card p-8 text-center text-sm text-slate-400 md:col-span-2">
              No provider applications in this view.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

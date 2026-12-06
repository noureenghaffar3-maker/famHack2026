import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { apiError } from "../api/client";
import StatusBadge from "../components/StatusBadge";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import { fmtDate, pkr } from "../utils/format";

const STATUSES = ["Requested", "Accepted", "On the way", "In Progress", "Completed", "Cancelled"];
const CATEGORIES = ["Home Services", "Health", "Bills & Top-ups", "Education"];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({ status: "all", category: "all", search: "" });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);

  useEffect(() => {
    api
      .get("/admin/stats")
      .then(({ data }) => setStats(data))
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/admin/bookings", {
          params: {
            status: filters.status,
            category: filters.category,
            search: filters.search || undefined,
            page,
            limit: 10,
          },
        });
        setRows(data.bookings || []);
        setMeta({ total: data.total, page: data.page, pages: data.pages });
      } catch (err) {
        setError(apiError(err));
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [filters, page]);

  const downloadReport = async (format) => {
    const setBusy = format === "pdf" ? setExportingPdf : setExportingCsv;
    setBusy(true);
    try {
      const res = await api.get(`/admin/reports/bookings.${format}`, {
        params: filters,
        responseType: "blob",
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sahulat-bookings.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(apiError(err, `Could not export ${format.toUpperCase()}`));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;
  if (error)
    return (
      <div className="container-page py-12">
        <div className="card p-8 text-center text-rose-700">{error}</div>
      </div>
    );

  const totals = stats?.totals || {};
  const maxStatus = Math.max(1, ...Object.values(stats?.byStatus || {}));
  const maxCategory = Math.max(1, ...Object.values(stats?.byCategory || {}));
  const maxMonth = Math.max(1, ...(stats?.monthlyRevenue || []).map((m) => m.total));

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Admin dashboard</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
            Marketplace overview
          </h1>
          <p className="text-sm text-slate-500">Marketplace health, bookings and revenue.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadReport("csv")}
            className="btn-outline btn-sm"
            disabled={exportingCsv}
          >
            <Icon name="chart" size={15} />
            {exportingCsv ? "Exporting..." : "Export CSV"}
          </button>
          <button
            onClick={() => downloadReport("pdf")}
            className="btn-outline btn-sm"
            disabled={exportingPdf}
          >
            <Icon name="download" size={15} />
            {exportingPdf ? "Exporting..." : "Export PDF"}
          </button>
          <Link to="/admin/providers" className="btn-primary btn-sm">
            <Icon name="users" size={15} />
            Applications ({totals.pendingProviders || 0})
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          label="Revenue (simulated)"
          value={pkr(totals.revenue)}
          icon="wallet"
          tone="bg-sahulat-green/10 text-sahulat-greenDark"
        />
        <Card
          label="Total bookings"
          value={totals.bookings ?? 0}
          icon="calendar"
          tone="bg-sahulat-blue/10 text-sahulat-blue"
        />
        <Card
          label="Customers"
          value={totals.customers ?? 0}
          icon="users"
          tone="bg-indigo-100 text-indigo-600"
        />
        <Card
          label="Verified providers"
          value={`${totals.verifiedProviders ?? 0} / ${totals.providers ?? 0}`}
          icon="shield"
          tone="bg-emerald-100 text-emerald-600"
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">By status</h2>
          <div className="mt-3 space-y-2">
            {STATUSES.map((s) => (
              <Bar
                key={s}
                label={s}
                value={stats?.byStatus?.[s] || 0}
                max={maxStatus}
                color="bg-sahulat-green"
                onClick={() => {
                  setFilters((f) => ({ ...f, status: s }));
                  setPage(1);
                  document.getElementById("bookings")?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">By category</h2>
          <div className="mt-3 space-y-2">
            {CATEGORIES.map((c) => (
              <Bar
                key={c}
                label={c}
                value={stats?.byCategory?.[c] || 0}
                max={maxCategory}
                color="bg-sahulat-blue"
                onClick={() => {
                  setFilters((f) => ({ ...f, category: c }));
                  setPage(1);
                  document.getElementById("bookings")?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Top areas</h2>
          <ul className="mt-3 space-y-2">
            {(stats?.byArea || []).slice(0, 6).map((a) => (
              <li key={a.area} className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{a.area}</span>
                <span className="font-semibold text-slate-800">{a.count}</span>
              </li>
            ))}
            {(stats?.byArea || []).length === 0 && (
              <li className="text-sm text-slate-400">No data yet.</li>
            )}
          </ul>
        </div>
      </div>

      <div className="mt-6 card p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Monthly revenue</h2>
        <div className="mt-4 flex items-end gap-3 overflow-x-auto pb-2">
          {(stats?.monthlyRevenue || []).map((m) => (
            <div key={m.month} className="flex min-w-12 flex-col items-center gap-1">
              <div
                className="w-8 rounded-t bg-sahulat-green/80"
                style={{ height: `${Math.max(6, (m.total / maxMonth) * 120)}px` }}
                title={pkr(m.total)}
              />
              <span className="text-[10px] text-slate-400">{m.month}</span>
            </div>
          ))}
          {(stats?.monthlyRevenue || []).length === 0 && (
            <p className="text-sm text-slate-400">No payments recorded yet.</p>
          )}
        </div>
      </div>

      <div id="bookings" className="mt-6 card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <h2 className="text-lg font-bold text-sahulat-ink">Bookings</h2>
          <div className="flex flex-wrap gap-2">
            <input
              className="input w-44 py-1.5 text-xs"
              placeholder="Search tracking/service"
              value={filters.search}
              onChange={(e) => {
                setFilters((f) => ({ ...f, search: e.target.value }));
                setPage(1);
              }}
            />
            <select
              className="input w-36 py-1.5 text-xs"
              value={filters.status}
              onChange={(e) => {
                setFilters((f) => ({ ...f, status: e.target.value }));
                setPage(1);
              }}
            >
              <option value="all">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              className="input w-40 py-1.5 text-xs"
              value={filters.category}
              onChange={(e) => {
                setFilters((f) => ({ ...f, category: e.target.value }));
                setPage(1);
              }}
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-4 py-3">Tracking</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Area</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <Link to={`/bookings/${b.id}`} className="font-semibold text-sahulat-blue hover:underline">
                      {b.trackingNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{b.serviceName}</td>
                  <td className="px-4 py-3 text-slate-600">{b.area}</td>
                  <td className="px-4 py-3 text-slate-600">{b.customer?.name}</td>
                  <td className="px-4 py-3 text-slate-600">{b.provider?.name}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700">
                    {pkr(b.finalPrice || b.quotedPrice)}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-400">{fmtDate(b.createdAt)}</td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-slate-400">
                    No bookings match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          <span>
            {meta.total} bookings &middot; page {meta.page} of {meta.pages}
          </span>
          <div className="flex gap-2">
            <button
              className="btn-outline btn-sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Prev
            </button>
            <button
              className="btn-outline btn-sm"
              disabled={page >= meta.pages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Card({ label, value, icon, tone }) {
  return (
    <div className="card p-5">
      <span className={`grid h-11 w-11 place-items-center rounded-2xl ${tone}`}>
        <Icon name={icon} size={21} />
      </span>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 font-display text-2xl font-extrabold text-sahulat-ink">{value}</p>
    </div>
  );
}

function Bar({ label, value, max, color, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-lg px-1 py-0.5 text-left transition ${
        onClick ? "hover:bg-slate-50" : ""
      }`}
    >
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-600">{label}</span>
        <span className="font-semibold text-slate-800">{value}</span>
      </div>
      <div className="mt-1 h-2 w-full rounded-full bg-slate-100">
        <div
          className={`h-2 rounded-full ${color}`}
          style={{ width: `${Math.round((value / max) * 100)}%` }}
        />
      </div>
    </button>
  );
}

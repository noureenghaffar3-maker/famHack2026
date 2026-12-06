import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import { fmtDateTime, pkr } from "../utils/format";

export default function Wallet() {
  const [data, setData] = useState(null);
  const [amount, setAmount] = useState(5000);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const res = await api.get("/wallet");
      setData(res.data);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const topUp = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const { data: res } = await api.post("/wallet/topup", { amount: Number(amount) });
      setMessage(`Wallet topped up. New balance: ${pkr(res.balance)}`);
      await load();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold text-sahulat-ink">Sahulat Wallet</h1>
      <p className="text-sm text-slate-500">Simulated prepaid wallet used to pay for bookings.</p>

      {error && <div className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>}
      {message && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <div className="card bg-gradient-to-br from-sahulat-green to-sahulat-greenDark p-6 text-white">
            <p className="text-sm text-white/70">Available balance</p>
            <p className="mt-1 text-3xl font-extrabold">{pkr(data.balance)}</p>
            <p className="mt-4 text-xs text-white/60">
              Payments are idempotent — a retry never charges you twice.
            </p>
          </div>

          <form onSubmit={topUp} className="card p-5">
            <label className="label">Top up (simulated)</label>
            <div className="flex gap-2">
              <input
                type="number"
                min="1"
                max="100000"
                className="input"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              <button type="submit" className="btn-primary" disabled={busy}>
                Add
              </button>
            </div>
            <div className="mt-2 flex gap-2">
              {[1000, 5000, 10000].map((v) => (
                <button
                  type="button"
                  key={v}
                  onClick={() => setAmount(v)}
                  className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200"
                >
                  +{v}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-400">
              This is a demo wallet; no real money is involved.
            </p>
          </form>
        </div>

        <div className="card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-400">Transactions</h2>
          <div className="mt-3 divide-y divide-slate-100">
            {data.transactions?.map((t) => (
              <div key={t._id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-slate-700">{t.reason}</p>
                  <p className="text-xs text-slate-400">
                    {fmtDateTime(t.createdAt)}
                    {t.booking ? ` · ${t.booking.trackingNumber}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-bold ${
                      t.type === "credit" ? "text-emerald-600" : "text-rose-600"
                    }`}
                  >
                    {t.type === "credit" ? "+" : "-"}
                    {pkr(t.amount).replace("PKR ", "")}
                  </p>
                  <p className="text-[11px] text-slate-400">Bal {pkr(t.balanceAfter)}</p>
                </div>
              </div>
            ))}
            {(!data.transactions || data.transactions.length === 0) && (
              <p className="py-8 text-center text-sm text-slate-400">No transactions yet.</p>
            )}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-3">
            <Link
              to="/customer"
              className="inline-flex items-center gap-1 text-sm font-semibold text-sahulat-green hover:underline"
            >
              <Icon name="chevronRight" size={15} className="rotate-180" />
              Back to dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

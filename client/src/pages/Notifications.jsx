import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import Icon from "../components/Icon";
import { timeAgo } from "../utils/format";

const ICONS = {
  booking_status: { icon: "activity", tone: "bg-sahulat-blue/10 text-sahulat-blue" },
  new_job: { icon: "tools", tone: "bg-sahulat-green/10 text-sahulat-greenDark" },
  payment: { icon: "wallet", tone: "bg-emerald-100 text-emerald-600" },
  provider: { icon: "shield", tone: "bg-indigo-100 text-indigo-600" },
  system: { icon: "bell", tone: "bg-slate-100 text-slate-500" },
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications", { params: { limit: 50 } });
      setItems(data.notifications || []);
    } catch (err) {
      setError(apiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((list) => list.map((n) => (n._id === id ? { ...n, read: true } : n)));
    } catch (err) {
      setError(apiError(err));
    }
  };

  const markAll = async () => {
    try {
      await api.patch("/notifications/read-all");
      setItems((list) => list.map((n) => ({ ...n, read: true })));
    } catch (err) {
      setError(apiError(err));
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="container-page max-w-3xl py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">Inbox</span>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-sahulat-ink">
            Notifications
          </h1>
          <p className="text-sm text-slate-500">Stored in MongoDB with unread counts and read state.</p>
        </div>
        <button onClick={markAll} className="btn-outline btn-sm">
          <Icon name="check" size={15} />
          Mark all read
        </button>
      </div>

      {error && (
        <div role="alert" className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">
          {error}
        </div>
      )}

      <div className="mt-5 card divide-y divide-slate-100 overflow-hidden">
        {items.map((n) => {
          const meta = ICONS[n.type] || ICONS.system;
          return (
            <div
              key={n._id}
              className={`flex items-start gap-3 px-5 py-4 transition ${
                n.read ? "bg-white" : "bg-sahulat-green/5"
              }`}
            >
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${meta.tone}`}>
                <Icon name={meta.icon} size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sahulat-ink">{n.title}</p>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-sahulat-green" />}
                </div>
                <p className="text-sm text-slate-600">{n.message}</p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                  <span>{timeAgo(n.createdAt)}</span>
                  {n.booking && (
                    <Link to={`/bookings/${n.booking}`} className="font-semibold text-sahulat-blue hover:underline">
                      View booking
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      onClick={() => markRead(n._id)}
                      className="font-semibold text-sahulat-green hover:underline"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {items.length === 0 && (
          <div className="px-5 py-14 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
              <Icon name="bell" size={26} />
            </span>
            <p className="mt-3 text-sm text-slate-400">You have no notifications yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

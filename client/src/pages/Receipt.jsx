import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import api, { apiError } from "../api/client";
import Spinner from "../components/Spinner";
import StatusBadge from "../components/StatusBadge";
import Icon from "../components/Icon";
import { fmtDateTime, pkr } from "../utils/format";

export default function Receipt() {
  const { paymentId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/payments/${paymentId}/receipt`)
      .then(({ data: res }) => setData(res))
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false));
  }, [paymentId]);

  if (loading) return <Spinner />;
  if (error)
    return (
      <div className="container-page py-12">
        <div className="card p-8 text-center text-rose-700">{error}</div>
      </div>
    );
  if (!data) return null;

  const { receipt, booking } = data;
  const publicBase = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
  const trackUrl = `${publicBase}/track/${booking.trackingNumber}`;

  return (
    <div className="container-page max-w-2xl py-8">
      <div className="mb-4 flex items-center justify-between">
        <Link
          to={`/bookings/${booking.id}`}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-sahulat-green"
        >
          <Icon name="chevronRight" size={15} className="rotate-180" />
          Back to booking
        </Link>
        <button onClick={() => window.print()} className="btn-outline btn-sm">
          Print receipt
        </button>
      </div>

      <div id="receipt" className="card overflow-hidden">
        <div className="flex items-center justify-between bg-sahulat-green px-6 py-5 text-white">
          <div>
            <p className="text-lg font-extrabold">Sahulat</p>
            <p className="text-xs text-white/70">Payment receipt</p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-wide text-white/70">Receipt</p>
            <p className="font-mono text-sm font-semibold">{receipt.receiptNumber}</p>
          </div>
        </div>

        <div className="grid gap-6 p-6 sm:grid-cols-[1fr_auto]">
          <div>
            <dl className="space-y-2 text-sm">
              <Row label="Status" value={<StatusBadge status={booking.status} />} />
              <Row label="Tracking" value={booking.trackingNumber} />
              <Row label="Service" value={booking.serviceName} />
              <Row label="Provider" value={booking.provider?.name || "-"} />
              <Row label="Scheduled" value={fmtDateTime(booking.scheduledFor)} />
              <Row label="Paid at" value={fmtDateTime(receipt.paidAt)} />
              <Row label="Method" value={receipt.method} />
              <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                <dt className="text-slate-500">Amount paid</dt>
                <dd className="text-lg font-extrabold text-sahulat-greenDark">{pkr(receipt.amount)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-slate-400">
              Scan the QR code to open the public tracking page. Refunds follow Sahulat policy and
              are credited to the original payment method.
            </p>
          </div>
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-100 p-4">
            <QRCodeSVG value={trackUrl} size={128} bgColor="#ffffff" fgColor="#12254A" />
            <p className="text-center text-[10px] text-slate-400">Scan to track</p>
          </div>
        </div>

        <div className="border-t border-dashed border-slate-200 bg-slate-50 px-6 py-4 text-center text-xs text-slate-500">
          Thank you for using Sahulat · FemHack 2026 synthetic demo
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-slate-700">{value}</dd>
    </div>
  );
}

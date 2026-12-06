export const pkr = (n) => `PKR ${Number(n || 0).toLocaleString("en-PK")}`;

export const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-PK", { day: "2-digit", month: "short", year: "numeric" })
    : "-";

export const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-PK", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "-";

export const fmtTime = (d) =>
  d ? new Date(d).toLocaleTimeString("en-PK", { hour: "2-digit", minute: "2-digit" }) : "-";

export const STATUS_STYLES = {
  Requested: "bg-amber-100 text-amber-800",
  Accepted: "bg-sky-100 text-sky-800",
  "On the way": "bg-indigo-100 text-indigo-800",
  "In Progress": "bg-blue-100 text-blue-800",
  Completed: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-rose-100 text-rose-700",
};

export const statusClass = (s) => STATUS_STYLES[s] || "bg-slate-100 text-slate-700";

export const CATEGORY_ICONS = {
  "Home Services": "🔧",
  Health: "🩺",
  "Bills & Top-ups": "🧾",
  Education: "📚",
};

export const homeFor = (role) => {
  if (role === "provider") return "/provider";
  if (role === "admin") return "/admin";
  return "/customer";
};

export const STATUS_STEPS = ["Requested", "Accepted", "On the way", "In Progress", "Completed"];

export const timeAgo = (date) => {
  const d = new Date(date).getTime();
  const diff = Math.floor((Date.now() - d) / 1000);
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
};

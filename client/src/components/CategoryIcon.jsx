import Icon from "./Icon";

export const CATEGORY_META = {
  "Home Services": { icon: "wrench", tone: "bg-sahulat-mint text-sahulat-greenDark" },
  Health: { icon: "heart", tone: "bg-rose-100 text-rose-600" },
  "Bills & Top-ups": { icon: "receipt", tone: "bg-amber-100 text-amber-700" },
  Education: { icon: "graduation", tone: "bg-indigo-100 text-indigo-600" },
};

export default function CategoryIcon({ category, size = 22, className = "", tile = true }) {
  const meta = CATEGORY_META[category] || { icon: "sparkles", tone: "bg-slate-100 text-slate-600" };
  if (!tile) return <Icon name={meta.icon} size={size} className={className} />;
  return (
    <span
      className={`inline-grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${meta.tone} ${className}`}
    >
      <Icon name={meta.icon} size={size} />
    </span>
  );
}

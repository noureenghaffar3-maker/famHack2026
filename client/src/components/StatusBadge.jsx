import { statusClass } from "../utils/format";

export default function StatusBadge({ status, className = "" }) {
  return <span className={`badge ${statusClass(status)} ${className}`}>{status}</span>;
}

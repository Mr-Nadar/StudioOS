export function inr(value) {
  const n = Math.round(Number(value || 0));
  return `${n < 0 ? "-" : ""}₹${Math.abs(n).toLocaleString("en-IN")}`;
}

/** Short Indian-style amount: ₹1.2L, ₹3.4Cr, ₹85K */
export function inrShort(value) {
  const n = Number(value || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(0)}K`;
  return `${sign}₹${abs.toFixed(0)}`;
}

/** Local date as YYYY-MM-DD */
export function todayStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function formatDate(str) {
  if (!str) return "—";
  const d = new Date(`${str}T00:00:00`);
  if (Number.isNaN(d.getTime())) return str;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function monthLabel(yyyyMm) {
  const d = new Date(`${yyyyMm}-01T00:00:00`);
  return d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
}

/** Whole days from today until `dateStr` (negative = past). */
export function daysUntil(dateStr) {
  if (!dateStr) return null;
  const a = new Date(`${todayStr()}T00:00:00`);
  const b = new Date(`${dateStr}T00:00:00`);
  return Math.round((b - a) / 86400000);
}

/** Human label + tone for a deadline. */
export function deadlineInfo(dueDate, status) {
  if (status === "Done") return { label: "Done", tone: "done" };
  const d = daysUntil(dueDate);
  if (d === null) return { label: "No deadline", tone: "none" };
  if (d < 0) return { label: `${-d}d overdue`, tone: "overdue" };
  if (d === 0) return { label: "Due today", tone: "today" };
  if (d === 1) return { label: "Due tomorrow", tone: "soon" };
  if (d <= 3) return { label: `Due in ${d}d`, tone: "soon" };
  return { label: formatDate(dueDate), tone: "later" };
}

export function errorMessage(err) {
  return err?.response?.data?.error || err?.response?.data?.message || err?.message || "Something went wrong";
}

export const idOf = (x) => (x && typeof x === "object" ? x._id || x.id : x) || "";

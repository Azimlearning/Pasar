const DAY_MS = 86_400_000;

/** Today in Malaysia as YYYY-MM-DD, whatever the visitor's own time zone. */
export function malaysiaToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kuala_Lumpur",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

export function isDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** "19 Dec 2026" from a plain date. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${date.slice(0, 10)}T00:00:00Z`),
  );
}

/** "19 Dec 2026, 3:20 pm" in Malaysia time. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date(iso));
}

/** "Sat" */
export function weekday(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** How fresh the harvest is, in words a buyer would use. */
export function freshness(harvestedOn: string, today: string): string {
  const days = daysBetween(harvestedOn, today);
  if (days < 0) return days === -1 ? "Harvest due tomorrow" : `Harvest due in ${-days} days`;
  if (days === 0) return "Picked today";
  if (days === 1) return "Picked yesterday";
  if (days < 14) return `Picked ${days} days ago`;
  return `Picked ${Math.floor(days / 7)} weeks ago`;
}

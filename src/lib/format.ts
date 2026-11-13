import { TIME_ZONE, TIME_ZONE_OFFSET } from "@/lib/constants";

const dateTimeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const dateFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** "Th 6, 20/11/2026 19:00" in Vietnam time. */
export function formatDateTime(iso: string) {
  return dateTimeFormatter.format(new Date(iso));
}

export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

/** "Th 6, 20/11/2026 19:00 – 21:00" */
export function formatSessionRange(startIso: string, endIso: string) {
  return `${formatDateTime(startIso)} – ${timeFormatter.format(new Date(endIso))}`;
}

export function formatCredits(amount: number) {
  return `${amount} giờ kỹ năng`;
}

export function formatSigned(amount: number) {
  return amount > 0 ? `+${amount}` : String(amount);
}

export function formatRating(value: number) {
  return Number(value).toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/**
 * Converts a `<input type="datetime-local">` value entered in Vietnam time
 * ("2026-11-20T19:00") into an ISO instant. Returns null when invalid.
 */
export function vietnamLocalToIso(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value}:00${TIME_ZONE_OFFSET}`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const vndFormatter = new Intl.NumberFormat("vi-VN");

/** 1500000 -> "1.500.000 đ" */
export function formatVnd(amount: number) {
  return `${vndFormatter.format(amount)} đ`;
}

/** Vietnam calendar date of an instant as a `<input type="date">` value ("2026-11-20"). */
export function toVietnamDateInput(iso: string) {
  return new Date(iso).toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });
}

/** The Vietnam calendar date `days` from now as a date input value (for `min`). */
export function vietnamDateInputFromNow(days: number, now: number = Date.now()) {
  return new Date(now + days * 24 * 60 * 60 * 1000).toLocaleDateString("sv-SE", { timeZone: TIME_ZONE });
}

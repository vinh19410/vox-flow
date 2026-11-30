import type { Plan } from "./data";

const DAY_MS = 24 * 60 * 60 * 1000;

const EXPIRY_FULL_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "Asia/Ho_Chi_Minh",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function planUntil(p: Pick<Plan, "id">, examDate: string | null): string {
  const now = Date.now();
  if (p.id === "pack") return "Không hết hạn · 3 lượt";
  if (p.id === "exam" && examDate) {
    const examEndMs = Date.parse(`${examDate}T23:59:59.999+07:00`);
    const capMs = now + 60 * DAY_MS;
    const targetMs = Number.isNaN(examEndMs) ? capMs : Math.min(examEndMs, capMs);
    return formatExpiryFull(targetMs);
  }
  const days = p.id === "week" ? 7 : p.id === "exam" ? 60 : 30;
  return formatExpiryFull(now + days * DAY_MS);
}

export function formatExamDateVn(examDate: string): string {
  const ms = Date.parse(`${examDate}T23:59:59.999+07:00`);
  return Number.isNaN(ms) ? examDate : formatExpiryFull(ms);
}

/**
 * Formats a timestamp as `DD/MM/YYYY` in `Asia/Ho_Chi_Minh` using `formatToParts`
 * so separators and field order do not drift across ICU/CLDR environments.
 */
export function formatExpiryFull(ms: number): string {
  if (!Number.isFinite(ms)) return "—";
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "—";
  const parts = EXPIRY_FULL_FORMATTER.formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value ?? "";
  const month = parts.find((part) => part.type === "month")?.value ?? "";
  const year = parts.find((part) => part.type === "year")?.value ?? "";
  return `${day}/${month}/${year}`;
}

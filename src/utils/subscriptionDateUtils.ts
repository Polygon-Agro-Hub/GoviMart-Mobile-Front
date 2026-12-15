import { MONTH_NAMES } from "@/constants/days_month";

export const ordinal = (n: number): string => {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
};

/**
 * Format "YYYY-MM-DD" as "13th January 2027".
 */
export const formatOrdinalLongDate = (iso?: string | null): string => {
  if (!iso) return "N/A";
  const clean = String(iso).slice(0, 10);
  const [y, m, d] = clean.split("-").map(Number);
  if (!y || !m || !d || !MONTH_NAMES[m - 1]) return String(iso);
  return `${ordinal(d)} ${MONTH_NAMES[m - 1]} ${y}`;
};

/**
 * Subtract calendar days from an ISO "YYYY-MM-DD" date string in UTC.
 */
export const subtractDaysFromIso = (
  iso?: string | null,
  days: number = 3,
): string | null => {
  if (!iso) return null;
  const clean = String(iso).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const d = new Date(`${clean}T00:00:00Z`);
  if (isNaN(d.getTime())) return null;
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

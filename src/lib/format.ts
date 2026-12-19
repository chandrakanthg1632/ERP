const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY ?? "USD";
const LOCALE = process.env.NEXT_PUBLIC_LOCALE ?? "en-US";

const money = new Intl.NumberFormat(LOCALE, { style: "currency", currency: CURRENCY });
const number = new Intl.NumberFormat(LOCALE);
const date = new Intl.DateTimeFormat(LOCALE, { year: "numeric", month: "short", day: "numeric" });
const dateTime = new Intl.DateTimeFormat(LOCALE, {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const formatMoney = (v: number) => money.format(v);
export const formatNumber = (v: number) => number.format(v);
export const formatDate = (v: Date | string) => date.format(new Date(v));
export const formatDateTime = (v: Date | string) => dateTime.format(new Date(v));

/** YYYY-MM-DD in local time, for <input type="date">. */
export function toDateInput(v: Date = new Date()) {
  const d = new Date(v);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** First value of a search param that may be repeated (?q=a&q=b). */
export function firstParam(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v) || undefined;
}

import Decimal from "decimal.js";
export const matches = (query: string, ...values: unknown[]) =>
  values.join(" ").toLowerCase().includes(query.trim().toLowerCase());
export const normalize = (v: string) =>
  v.trim().replace(/\s/g, "").replace(",", ".");
export function fmt(v: string | number | Decimal, digits = 3) {
  try {
    return new Decimal(v)
      .toFixed(digits)
      .replace(".", ",")
      .replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  } catch {
    return "—";
  }
}
export const day = (d: string) => d.slice(0, 10).split("-").reverse().join(".");
export const nowDay = () =>
  new Date(Date.now() + 10800000).toISOString().slice(0, 10);
export const stamp = (d: string) =>
  new Date(d).toLocaleString("ru-RU", {
    timeZone: "Europe/Moscow",
    dateStyle: "short",
    timeStyle: "short",
  });
export const decimalValue = (s: string) => new Decimal(s || 0);

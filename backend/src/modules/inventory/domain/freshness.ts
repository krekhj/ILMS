export function isStale(confirmed: Date, now = new Date()) {
  return now.getTime() - confirmed.getTime() > 7 * 86400000;
}

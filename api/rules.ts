import Decimal from "decimal.js";
export class Invalid extends Error {
  constructor(
    message: string,
    readonly field?: string,
  ) {
    super(message);
  }
}
export function quantity(value: string, allowZero = false) {
  if (!/^\d{1,15}(\.\d{1,3})?$/.test(value))
    throw new Invalid(
      "Количество должно быть неотрицательным числом с точностью до 0,001 т",
      "total",
    );
  const n = new Decimal(value);
  if (!allowZero && n.isZero())
    throw new Invalid("Количество должно быть больше нуля", "total");
  return n;
}
export function adjust(
  total: string,
  reserved: string,
  value: string,
  reason: string,
) {
  if (!reason.trim())
    throw new Invalid("Укажите причину корректировки", "reason");
  const n = quantity(value, true);
  if (n.gt(total))
    throw new Invalid(
      "Увеличить остаток можно только оформлением пополнения",
      "total",
    );
  if (n.lt(reserved)) throw new Invalid("Количество меньше резерва", "total");
  return n;
}
export function priceAlert(old: string, next: string) {
  return new Decimal(old).minus(next).abs().gt(new Decimal(old).times("0.30"));
}
export function isStale(confirmed: Date, now = new Date()) {
  return now.getTime() - confirmed.getTime() > 7 * 86400000;
}
export function priceDay(value: string, now = new Date()) {
  const date = new Date(value + "T00:00:00Z");
  if (
    !/^\d{4}-\d\d-\d\d$/.test(value) ||
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value ||
    value.startsWith("0000")
  )
    throw new Invalid("Укажите дату цены", "priceDate");
  if (value > new Date(+now + 10800000).toISOString().slice(0, 10))
    throw new Invalid("Дата цены не может быть в будущем", "priceDate");
  return date;
}
export function actual(
  value: string,
  m: {
    unit: string;
    name: string;
    min: Decimal.Value | null;
    max: Decimal.Value | null;
  },
) {
  if (!/^-?\d{1,12}(\.\d{1,6})?$/.test(value))
    throw new Invalid(m.name + " — укажите число с точностью до 6 знаков");
  const n = new Decimal(value);
  if (m.unit === "%" && (n.lt(0) || n.gt(100)))
    throw new Invalid(m.name + " — от 0 до 100 %");
  if ((m.min !== null && n.lt(m.min)) || (m.max !== null && n.gt(m.max)))
    throw new Invalid(m.name + " — значение вне допустимых пределов");
  return n.toFixed();
}

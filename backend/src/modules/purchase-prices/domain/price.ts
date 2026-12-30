import Decimal from "decimal.js";
import { Invalid } from "../../../common/errors/invalid";
export function priceAlert(old: string, next: string) {
  return new Decimal(old).minus(next).abs().gt(new Decimal(old).times("0.30"));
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

export type PriceInput = {
  action?: string;
  price?: string;
  priceDate?: string;
  confirmPrice?: string;
};
export function resolvePurchasePrice(
  input: PriceInput,
  previous: { price: string; priceDate: Date } | null,
  now: Date,
) {
  const price = new Decimal(input.price ?? previous?.price ?? 0);
  if (!price.gt(0)) throw new Invalid("Цена должна быть больше нуля", "price");
  const amountChanged = !previous || !price.eq(previous.price);
  const correctDate = input.action === "edit" && input.priceDate !== undefined;
  const priceDate =
    !previous || amountChanged || correctDate
      ? priceDay(input.priceDate ?? "", now)
      : previous.priceDate;
  return {
    price: price.toFixed(),
    priceDate,
    amountChanged,
    priceChanged:
      amountChanged || previous?.priceDate.getTime() !== priceDate.getTime(),
  };
}

export function percentDifference(old: string, next: string) {
  return new Decimal(next).minus(old).abs().times(100).div(old).toFixed(2);
}

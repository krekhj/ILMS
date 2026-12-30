import Decimal from "decimal.js";
import { Invalid } from "../../../common/errors/invalid";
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

import Decimal from "decimal.js";
import { Invalid } from "../../../common/errors/invalid";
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

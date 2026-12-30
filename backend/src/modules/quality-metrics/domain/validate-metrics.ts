import Decimal from "decimal.js";
import { z } from "zod";
import { Invalid } from "../../../common/errors/invalid";
import { metric } from "../dto/metric";
import { actual } from "./actual";
export function checkMetrics(metrics: z.infer<typeof metric>[]) {
  const names = new Set<string>(),
    ids = new Set<number>();
  for (const m of metrics) {
    if (names.has(m.name.toLowerCase()) || (m.id && ids.has(m.id)))
      throw new Invalid("Показатели не должны повторяться");
    names.add(m.name.toLowerCase());
    if (m.id) ids.add(m.id);
    actual(m.norm, m);
    if (
      m.unit === "%" &&
      [m.min, m.max].some(
        (x) => x !== null && (new Decimal(x).lt(0) || new Decimal(x).gt(100)),
      )
    )
      throw new Invalid("Пределы процента — от 0 до 100");
    if (new Decimal(m.tolerance).lt(0))
      throw new Invalid("Допуск не может быть отрицательным");
  }
}

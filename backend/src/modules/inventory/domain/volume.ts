import { Prisma, Stock } from "@prisma/client";
import { Invalid } from "../../../common/errors/invalid";
import { Input } from "../dto/stock-command";
import { quantity } from "./quantity";
export function volume(
  input: Extract<Input, { total: string }>,
  previous: Stock | null,
) {
  const reserved = previous?.reserved ?? new Prisma.Decimal(0);
  const n = new Prisma.Decimal(quantity(input.total).toFixed());
  if (n.lt(reserved)) throw new Invalid("Новый объём меньше резерва", "total");
  return n;
}

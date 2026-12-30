import { Stock, StockDetails, writeStock } from "@/entities/stock";
import { normalize } from "@/shared/lib";
export function replenishStock(
  stock: Stock,
  total: string,
  details: StockDetails,
  files: File[],
) {
  return writeStock(
    {
      ...details,
      action: "receive",
      version: stock.version,
      total: normalize(total),
    },
    files,
    stock.id,
  );
}

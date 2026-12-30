import { Stock, StockDetails, writeStock } from "@/entities/stock";
export function editStock(stock: Stock, details: StockDetails, files: File[]) {
  return writeStock(
    { ...details, action: "edit", version: stock.version },
    files,
    stock.id,
  );
}

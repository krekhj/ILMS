import { z } from "zod";
import { api, InitialStock, StockCommand } from "@/shared/api";
const savedStock = z.object({ id: z.number().int().positive() });

export type StockDetails = Pick<
  InitialStock,
  "priceDate" | "confirmPrice" | "cropVersion" | "facts"
> & { price?: string };

export async function writeStock(
  data: InitialStock | StockCommand,
  files: File[],
  id?: number,
) {
  const body = new FormData();
  body.append("payload", JSON.stringify(data));
  for (const file of files) body.append("photos", file);
  const response = await api<unknown>(id ? "stocks/" + id : "stocks", body);
  return savedStock.parse(response);
}

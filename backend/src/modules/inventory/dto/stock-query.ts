import { z } from "zod";
export const stockQuery = z.strictObject({
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  stale: z.enum(["true", "false"]).optional(),
});
export type StockQuery = z.infer<typeof stockQuery>;

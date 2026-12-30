import { z } from "zod";
import { id } from "../../../common/validation/fields";
const values = {
  price: z
    .string()
    .regex(/^\d{1,16}(\.\d{1,2})?$/, "Укажите цену с точностью до копейки")
    .optional(),
  priceDate: z.string().optional(),
  confirmPrice: z.string().max(80).optional(),
  facts: z.record(z.string().regex(/^\d+$/), z.string().max(30)).optional(),
  cropVersion: id.optional(),
};
export const initial = z.strictObject({
  ...values,
  price: values.price.unwrap(),
  priceDate: z.iso.date(),
  supplierId: id,
  loadingId: id,
  cropId: id,
  total: z.string(),
});
export const change = z.discriminatedUnion("action", [
  z.strictObject({
    ...values,
    action: z.literal("receive"),
    version: id,
    total: z.string(),
  }),
  z.strictObject({ ...values, action: z.literal("edit"), version: id }),
  z.strictObject({
    action: z.literal("adjust"),
    version: id,
    total: z.string(),
    reason: z.string().trim().min(1, "Укажите причину корректировки").max(1000),
  }),
  z.strictObject({ action: z.literal("confirm"), version: id }),
]);
type Initial = z.infer<typeof initial>;
type Change = z.infer<typeof change>;
export type Input = Initial | Change;

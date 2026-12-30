import { z } from "zod";
import { catalogFields } from "../../../common/validation/catalog-entry";
import { name } from "../../../common/validation/fields";
export const deliveryPointEntry = z.strictObject({
  ...catalogFields,
  type: z.literal("delivery"),
  kind: name,
  country: name,
});
export type DeliveryPointEntry = z.infer<typeof deliveryPointEntry>;

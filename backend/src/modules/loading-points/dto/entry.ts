import { z } from "zod";
import { catalogFields } from "../../../common/validation/catalog-entry";
import { id, name } from "../../../common/validation/fields";
export const loadingPointEntry = z.strictObject({
  ...catalogFields,
  type: z.literal("loading"),
  supplierId: id,
  region: name,
  address: name,
});
export type LoadingPointEntry = z.infer<typeof loadingPointEntry>;

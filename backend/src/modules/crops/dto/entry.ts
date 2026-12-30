import { z } from "zod";
import { catalogFields } from "../../../common/validation/catalog-entry";
import { metric } from "../../quality-metrics/dto/metric";
export const cropEntry = z.strictObject({
  ...catalogFields,
  type: z.literal("crops"),
  metrics: z.array(metric),
});
export type CropEntry = z.infer<typeof cropEntry>;

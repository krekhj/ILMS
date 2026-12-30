import { z } from "zod";
import { id, name } from "../../../common/validation/fields";
const decimal = z.string().regex(/^-?\d{1,12}(\.\d{1,6})?$/, "Укажите число");
export const metric = z.strictObject({
  id: id.optional(),
  name,
  unit: name,
  mode: z.enum(["MIN", "MAX", "BAND"]),
  norm: decimal,
  min: decimal.nullable().default(null),
  max: decimal.nullable().default(null),
  tolerance: decimal.default("0"),
});

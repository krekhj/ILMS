import { z } from "zod";
import {
  catalogFields,
  optionalText,
} from "../../../common/validation/catalog-entry";
import { name } from "../../../common/validation/fields";
export const supplierEntry = z.strictObject({
  ...catalogFields,
  type: z.literal("suppliers"),
  region: name,
  inn: z.string().regex(/^\d{10}(\d{2})?$/, "Укажите 10 или 12 цифр"),
  contact: optionalText,
  phone: optionalText,
  email: z.union([z.email(), z.literal("")]).default(""),
});
export type SupplierEntry = z.infer<typeof supplierEntry>;

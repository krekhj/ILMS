import { z } from "zod";
import { supplierEntry } from "../../suppliers/dto/entry";
import { loadingPointEntry } from "../../loading-points/dto/entry";
import { deliveryPointEntry } from "../../delivery-points/dto/entry";
import { cropEntry } from "../../crops/dto/entry";
export const entries = z.discriminatedUnion("type", [
  supplierEntry,
  loadingPointEntry,
  deliveryPointEntry,
  cropEntry,
]);
export type Entry = z.infer<typeof entries>;

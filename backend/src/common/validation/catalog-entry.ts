import { z } from "zod";
import { id, name } from "./fields";
export const catalogFields = {
  name,
  archived: z.boolean().default(false),
  version: id.optional(),
};
export const optionalText = z.string().trim().max(250).default("");
export function catalogValues(
  entry: { name: string; archived: boolean; version?: number },
  key?: number,
) {
  return {
    name: entry.name,
    archived: entry.archived,
    version: key ? entry.version! + 1 : 1,
  };
}

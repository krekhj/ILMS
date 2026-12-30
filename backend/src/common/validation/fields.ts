import { z } from "zod";
export const id = z.number().int().positive().max(2147483647);
export const name = z.string().trim().min(1, "Укажите наименование").max(200);
export const revision = z.strictObject({ version: id });
export const login = z.string().trim().min(1).max(100).toLowerCase();

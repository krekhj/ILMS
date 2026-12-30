import { Role } from "@prisma/client";
import { z } from "zod";
import { id, login, name } from "../../../common/validation/fields";
const password = z
  .string()
  .min(8, "Пароль должен содержать не менее 8 символов")
  .max(256);
export const createUser = z.strictObject({
  login,
  password,
  name,
  role: z.enum(Role),
  enabled: z.boolean().default(true),
});
export const updateUser = createUser.extend({
  version: id,
  password: password.optional(),
});

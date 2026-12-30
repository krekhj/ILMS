import { z } from "zod";
import { login } from "../../../common/validation/fields";
export const credentials = z.strictObject({
  login,
  password: z.string().min(1).max(256),
});

import { User } from "@/entities/user";
import { UserBody, api } from "@/shared/api";
export type Form = {
  name: string;
  login: string;
  password: string;
  role: UserBody["role"];
  enabled: boolean;
};
export function saveUser(row: User | null, values: Form) {
  return api(
    "users" + (row ? "/" + row.id : ""),
    {
      ...values,
      version: row?.version,
      password: values.password || undefined,
    },
    row ? "PUT" : "POST",
  );
}

import { createContext, useContext } from "react";
export const roles = {
  ADMIN: "Руководство",
  TRADER: "Трейдер (закупщик)",
  SALES: "Менеджер по продажам",
};
export type User = {
  id: number;
  name: string;
  login: string;
  role: keyof typeof roles;
  version: number;
  enabled: boolean;
  lockedUntil: string | null;
  lastLogin: string | null;
};
export const UserContext = createContext<User | null>(null);
export function useUser() {
  const value = useContext(UserContext);
  if (!value) throw new Error("Missing UserContext");
  return value;
}

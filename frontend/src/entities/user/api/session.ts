import { api, client, LoginBody, useList } from "@/shared/api";
import { User } from "../model/user";
export const getSession = () => api<User>("auth/me");
export const signIn = (data: LoginBody) => api<User>("auth/login", data);
export async function logout() {
  await api("auth/logout", {});
  client.clear();
  window.location.assign("/");
}
export const useUsers = () => useList<User[]>("users");

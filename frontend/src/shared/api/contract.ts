import type { paths } from "./openapi";
export type LoginBody =
  paths["/api/auth/login"]["post"]["requestBody"]["content"]["application/json"];
export type UserBody =
  paths["/api/users"]["post"]["requestBody"]["content"]["application/json"];
export type StockCommand =
  paths["/api/stocks/{id}"]["post"]["requestBody"]["content"]["application/json"];
export type InitialStock =
  paths["/api/stocks"]["post"]["requestBody"]["content"]["application/json"];

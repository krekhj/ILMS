import { Role } from "@prisma/client";
import { Request } from "express";
export const idle = 8 * 3600000;
export type Principal = {
  sid: string;
  id: number;
  role: Role;
  name: string;
  login: string;
};
export type Authed = Request & { actor: Omit<Principal, "sid">; sid: string };
export const userFields = {
  id: true,
  login: true,
  name: true,
  role: true,
  enabled: true,
  version: true,
  lastLogin: true,
  lockedUntil: true,
} as const;

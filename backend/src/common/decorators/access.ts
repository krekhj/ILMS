import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import { Authed, Principal } from "../auth/principal";
export const Actor = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Principal => {
    const req = ctx.switchToHttp().getRequest<Authed>();
    return { ...req.actor, sid: req.sid };
  },
);
export const Roles = (...roles: Role[]) => SetMetadata("roles", roles);
export const Writers = () => Roles("ADMIN", "TRADER");

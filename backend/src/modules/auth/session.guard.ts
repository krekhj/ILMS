import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { Role } from "@prisma/client";
import { Authed, idle, userFields } from "../../common/auth/principal";
import { PrismaService } from "../../database/prisma.service";
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private db: PrismaService,
    private jwt: JwtService,
    private reflector: Reflector,
  ) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Authed>();
    if (!["GET", "HEAD"].includes(req.method) && req.headers["x-uolp"] !== "1")
      throw new ForbiddenException("Недопустимый источник запроса");
    if (this.reflector.get("public", ctx.getHandler())) return true;
    let sid: string;
    try {
      sid = this.jwt.verify(req.cookies.session, { algorithms: ["HS256"] }).sid;
    } catch {
      throw new UnauthorizedException("Войдите в систему");
    }
    const now = new Date();
    const s = await this.db.session
      .update({
        where: {
          id: sid,
          lastSeen: { gt: new Date(+now - idle) },
          user: { enabled: true },
        },
        data: { lastSeen: now },
        select: { user: { select: userFields } },
      })
      .catch((e: unknown) => {
        if ((e as { code?: string }).code === "P2025") return null;
        throw e;
      });
    if (!s) throw new UnauthorizedException("Сеанс завершён. Войдите снова");
    req.actor = s.user;
    req.sid = sid;
    const allowed = this.reflector.getAllAndOverride<Role[]>("roles", [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (allowed && !allowed.includes(s.user.role))
      throw new ForbiddenException("Недостаточно прав для этого действия");
    return true;
  }
}

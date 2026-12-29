import {
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  ForbiddenException,
  Get,
  HttpException,
  Injectable,
  Module,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Req,
  Res,
  SetMetadata,
  UnauthorizedException,
} from "@nestjs/common";
import { APP_GUARD, Reflector } from "@nestjs/core";
import { JwtModule, JwtService } from "@nestjs/jwt";
import { Role } from "@prisma/client";
import { Response } from "express";
import { hash, verify } from "argon2";
import { z } from "zod";
import {
  Actor,
  Authed,
  BodySpec,
  Db,
  Principal,
  Roles,
  audit,
  id,
  matchVersion,
  name,
  userFields,
  idle,
} from "./shared";
import { Invalid } from "./rules";

const credentials = z.strictObject({
  login: z.string().trim().min(1).max(100).toLowerCase(),
  password: z.string().min(1).max(256),
});
const password = z
  .string()
  .min(8, "Пароль должен содержать не менее 8 символов")
  .max(256);
const createUser = credentials.extend({
  password,
  name,
  role: z.enum(Role),
  enabled: z.boolean().default(true),
});
const updateUser = createUser.extend({
  version: id,
  password: password.optional(),
});

const cookie = {
  httpOnly: true,
  sameSite: "strict" as const,
  secure: process.env.COOKIE_SECURE === "true",
  path: "/api",
};
const generic = "Неверный логин или пароль";
@Injectable()
class Guard implements CanActivate {
  constructor(
    private db: Db,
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
@Injectable()
class IdentityService {
  private dummy = hash(crypto.randomUUID());
  constructor(
    private db: Db,
    private jwt: JwtService,
  ) {}
  list() {
    return this.db.user.findMany({
      select: userFields,
      orderBy: { id: "asc" },
    });
  }
  logout(sid: string) {
    return this.db.session.deleteMany({ where: { id: sid } });
  }
  async login(body: z.infer<typeof credentials>) {
    const found = await this.db.user.findUnique({
      where: { login: body.login },
    });
    const ok = await verify(found?.hash ?? (await this.dummy), body.password);
    if (!found || !found.enabled) throw new UnauthorizedException(generic);
    const result = await this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(804311, ${found.id}::integer)`;
      const u = await tx.user.findUniqueOrThrow({ where: { id: found.id } });
      const now = new Date();
      if (!u.enabled || u.hash !== found.hash || u.login !== body.login)
        return null;
      if (u.lockedUntil && u.lockedUntil > now) return { until: u.lockedUntil };
      if (!ok) {
        const count = (u.lockedUntil ? 0 : u.failures) + 1;
        const until = count >= 5 ? new Date(+now + 900000) : null;
        await tx.user.update({
          where: { id: u.id },
          data: { failures: count, lockedUntil: until },
        });
        await audit(tx, u.id, "login.failed", { locked: !!until });
        return until ? { until } : null;
      }
      const user = await tx.user.update({
        where: { id: u.id },
        data: { failures: 0, lockedUntil: null, lastLogin: now },
        select: userFields,
      });
      await tx.session.deleteMany({
        where: { userId: u.id, lastSeen: { lte: new Date(+now - idle) } },
      });
      const session = await tx.session.create({ data: { userId: u.id } });
      await audit(tx, u.id, "login", {});
      return { user, token: this.jwt.sign({ sid: session.id }) };
    });
    if (!result) throw new UnauthorizedException(generic);
    if (result.until)
      throw new HttpException(
        {
          message:
            "Вход временно заблокирован. Слишком много неудачных попыток",
          until: result.until,
        },
        429,
      );
    return result;
  }
  async save(
    actor: Principal,
    body: z.infer<typeof updateUser> | z.infer<typeof createUser>,
    userId?: number,
  ) {
    const digest = body.password ? await hash(body.password) : undefined;
    return this.db.write(actor, async (tx) => {
      if (userId !== undefined)
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(804311, ${userId}::integer)`;
      const old =
        userId === undefined
          ? null
          : await tx.user.findUniqueOrThrow({
              where: { id: userId },
              select: userFields,
            });
      if (old && "version" in body) matchVersion(old, body.version);
      if (
        await tx.user.findFirst({
          where: { login: body.login, id: { not: userId } },
        })
      )
        throw new Invalid("Пользователь с таким логином уже есть", "login");
      if (
        old?.role === "ADMIN" &&
        old.enabled &&
        (!body.enabled || body.role !== "ADMIN") &&
        (await tx.user.count({ where: { role: "ADMIN", enabled: true } })) === 1
      )
        throw new Invalid("Нужен хотя бы один активный руководитель");
      const data = {
        name: body.name,
        login: body.login,
        role: body.role,
        enabled: body.enabled,
      };
      const user = old
        ? await tx.user.update({
            where: { id: old.id },
            data: { ...data, hash: digest, version: { increment: 1 } },
            select: userFields,
          })
        : await tx.user.create({
            data: { ...data, hash: digest! },
            select: userFields,
          });
      if (
        old &&
        (digest ||
          !user.enabled ||
          old.role !== user.role ||
          old.login !== user.login)
      )
        await tx.session.deleteMany({ where: { userId: user.id } });
      await audit(tx, actor.id, old ? "user.edit" : "user.create", {
        old,
        user,
        passwordSet: !!digest,
      });
      return user;
    });
  }
}
@Controller()
class IdentityController {
  constructor(private service: IdentityService) {}
  @SetMetadata("public", true)
  @Post("auth/login")
  @BodySpec(credentials)
  async login(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.service.login(credentials.parse(body));
    res.cookie("session", result.token, cookie);
    return result.user;
  }
  @Get("auth/me") me(@Req() req: Authed) {
    return req.actor;
  }
  @Post("auth/logout") async logout(
    @Req() req: Authed,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.service.logout(req.sid);
    res.clearCookie("session", cookie);
    return { ok: true };
  }
  @Roles("ADMIN") @Get("users") list() {
    return this.service.list();
  }
  @Roles("ADMIN")
  @Post("users")
  @BodySpec(createUser)
  create(@Actor() user: Principal, @Body() body: unknown) {
    return this.service.save(user, createUser.parse(body));
  }
  @Roles("ADMIN")
  @Put("users/:id")
  @BodySpec(updateUser)
  update(
    @Actor() user: Principal,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
  ) {
    return this.service.save(user, updateUser.parse(body), id.parse(key));
  }
}
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32)
          throw new Error("JWT_SECRET должен содержать минимум 32 символа");
        return { secret };
      },
    }),
  ],
  providers: [IdentityService, { provide: APP_GUARD, useClass: Guard }],
  controllers: [IdentityController],
})
export class IdentityModule {}

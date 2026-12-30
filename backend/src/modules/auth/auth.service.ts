import {
  HttpException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { hash, verify } from "argon2";
import { z } from "zod";
import { idle, userFields } from "../../common/auth/principal";
import { PrismaService } from "../../database/prisma.service";
import { AuditService } from "../audit/audit.service";
import { credentials } from "./dto/credentials";
const generic = "Неверный логин или пароль";
@Injectable()
export class AuthService {
  private dummy = hash(crypto.randomUUID());
  constructor(
    private db: PrismaService,
    private jwt: JwtService,
    private audit: AuditService,
  ) {}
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
        await this.audit.record(tx, u.id, "login.failed", { locked: !!until });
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
      await this.audit.record(tx, u.id, "login", {});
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
}

import { Injectable } from "@nestjs/common";
import { hash } from "argon2";
import { z } from "zod";
import { Principal, userFields } from "../../common/auth/principal";
import { Invalid } from "../../common/errors/invalid";
import { matchVersion } from "../../common/validation/version";
import { PrismaService } from "../../database/prisma.service";
import { AuditService } from "../audit/audit.service";
import { createUser, updateUser } from "./dto/user";
@Injectable()
export class UsersService {
  constructor(
    private db: PrismaService,
    private audit: AuditService,
  ) {}
  list() {
    return this.db.user.findMany({
      select: userFields,
      orderBy: { id: "asc" },
    });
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
      await this.audit.record(tx, actor.id, old ? "user.edit" : "user.create", {
        old,
        user,
        passwordSet: !!digest,
      });
      return user;
    });
  }
}

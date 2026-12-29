import type { SchemaObject } from "@nestjs/swagger/dist/interfaces/open-api-spec.interface";
import {
  ArgumentsHost,
  Catch,
  ConflictException,
  ExceptionFilter,
  Global,
  HttpException,
  Injectable,
  Module,
  OnModuleDestroy,
  SetMetadata,
  UnauthorizedException,
  createParamDecorator,
  ExecutionContext,
} from "@nestjs/common";
import { ApiBody } from "@nestjs/swagger";
import { PrismaClient, Prisma, Role } from "@prisma/client";
import { Request, Response } from "express";
import { z } from "zod";
import { Invalid } from "./rules";
export type Tx = Prisma.TransactionClient;
export const idle = 8 * 3600000;
export type Principal = {
  sid: string;
  id: number;
  role: Role;
  name: string;
  login: string;
};
export type Authed = Request & { actor: Omit<Principal, "sid">; sid: string };
export const Actor = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): Principal => {
    const req = ctx.switchToHttp().getRequest<Authed>();
    return { ...req.actor, sid: req.sid };
  },
);
export const Roles = (...roles: Role[]) => SetMetadata("roles", roles);
export const Writers = () => Roles("ADMIN", "TRADER");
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
export const id = z.number().int().positive().max(2147483647);
export const name = z.string().trim().min(1, "Укажите наименование").max(200);
export const revision = z.strictObject({ version: id });
export const BodySpec = (schema: z.ZodType) =>
  ApiBody({
    schema: z.toJSONSchema(schema, {
      io: "input",
      target: "openapi-3.0",
    }) as SchemaObject,
  });
export function matchVersion(row: { version: number }, version?: number) {
  if (row.version !== version)
    throw new ConflictException(
      "Запись уже изменена. Обновите страницу и проверьте данные",
    );
}
export function json(data: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(data));
}
export async function audit(
  tx: Tx,
  actorId: number,
  action: string,
  data: unknown,
) {
  await tx.audit.create({ data: { actorId, action, data: json(data) } });
}
@Injectable()
export class Db extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy() {
    await this.$disconnect();
  }
  write<T>(actor: Principal, fn: (tx: Tx) => Promise<T>) {
    return this.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(804310)`;
        // The account could have changed while a file was being decoded or a write was queued.
        const active = await tx.session.findFirst({
          where: {
            id: actor.sid,
            userId: actor.id,
            user: { enabled: true, role: actor.role },
            lastSeen: { gt: new Date(Date.now() - idle) },
          },
          select: { id: true },
        });
        if (!active)
          throw new UnauthorizedException("Сеанс завершён. Войдите снова");
        return fn(tx);
      },
      { timeout: 15000 },
    );
  }
}
@Global()
@Module({ providers: [Db], exports: [Db] })
export class DatabaseModule {}
const fields: Record<string, string> = {
  login: "Логин",
  password: "Пароль",
  name: "Наименование",
  region: "Регион",
  inn: "ИНН",
  supplierId: "Поставщик",
  loadingId: "Точка погрузки",
  cropId: "Культура",
  price: "Цена",
  priceDate: "Дата цены",
  total: "Количество",
  reason: "Причина",
  address: "Адрес",
  country: "Страна",
  unit: "Единица",
  norm: "Норматив",
  email: "Эл. почта",
  kind: "Тип",
};
@Catch()
export class Errors implements ExceptionFilter {
  catch(e: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (e instanceof Invalid)
      return res.status(400).json({ message: e.message, field: e.field });
    if (e instanceof z.ZodError) {
      const issue = e.issues[0],
        field = String(issue.path.at(-1) ?? "");
      const reason = /[а-яё]/i.test(issue.message)
        ? issue.message
        : "Проверьте заполнение поля";
      return res.status(400).json({
        message: field
          ? (fields[field] || field) + " — " + reason
          : "Проверьте данные формы",
        field,
      });
    }
    if (e instanceof HttpException) {
      const body = e.getResponse();
      return res
        .status(e.getStatus())
        .json(
          e.getStatus() === 413
            ? { message: "Можно загрузить JPEG или PNG до 10 МБ" }
            : typeof body === "string"
              ? { message: body }
              : body,
        );
    }
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2025")
        return res.status(404).json({ message: "Запись не найдена" });
      if (e.code === "P2002")
        return res.status(409).json({
          message: "Запись с таким наименованием уже есть",
          field: "name",
        });
      if (e.code === "P2003")
        return res.status(409).json({
          message: "Запись используется. Переведите её в архив",
          code: "USED",
        });
    }
    console.error(
      "Ошибка обработки запроса",
      e instanceof Error ? e.constructor.name : "unknown",
    );
    return res.status(500).json({
      message: "Не удалось сохранить или получить данные. Повторите попытку",
    });
  }
}

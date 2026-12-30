import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { Response } from "express";
import { z } from "zod";
import { Invalid } from "../errors/invalid";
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

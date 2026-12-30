import { ConflictException } from "@nestjs/common";
export function matchVersion(row: { version: number }, version?: number) {
  if (row.version !== version)
    throw new ConflictException(
      "Запись уже изменена. Обновите страницу и проверьте данные",
    );
}

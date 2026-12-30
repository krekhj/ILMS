import { FilesInterceptor } from "@nestjs/platform-express";
import { Invalid } from "../../../common/errors/invalid";
export function unpack(body: unknown) {
  if (
    body &&
    typeof body === "object" &&
    "payload" in body &&
    typeof body.payload === "string"
  ) {
    try {
      return JSON.parse(body.payload);
    } catch {
      throw new Invalid("Проверьте данные формы");
    }
  }
  return body;
}
export const upload = FilesInterceptor("photos", 10, {
  limits: { fileSize: 10485760, fields: 1, fieldSize: 1048576 },
});

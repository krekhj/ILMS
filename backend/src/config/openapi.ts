import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
export function setupOpenApi(app: INestApplication) {
  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("УОЛП")
      .setDescription(
        "Для записи передайте X-UOLP: 1. Для фотографий отправьте multipart с JSON в payload и файлами photos.",
      )
      .setVersion("1.0")
      .addCookieAuth("session")
      .build(),
    {
      operationIdFactory: (controller, method) =>
        (["AuthController", "UsersController"].includes(controller)
          ? "IdentityController"
          : controller) +
        "_" +
        method,
    },
  );
  for (const [route, methods] of Object.entries(doc.paths)) {
    for (const method of ["get", "post", "put", "delete"] as const) {
      const op = methods[method];
      if (!op) continue;
      if (route !== "/api/auth/login") op.security = [{ cookie: [] }];
      if (method !== "get")
        op.parameters = [
          ...(op.parameters ?? []),
          {
            in: "header",
            name: "X-UOLP",
            required: true,
            schema: { type: "string", enum: ["1"], default: "1" },
          },
        ];
      const body = op.requestBody;
      if (body && "content" in body && body.content["multipart/form-data"]) {
        body.content["multipart/form-data"] = {
          schema: {
            type: "object",
            required: ["payload"],
            properties: {
              payload: {
                type: "string",
                description: "JSON команды, см. application/json",
              },
              photos: {
                type: "array",
                maxItems: 10,
                items: { type: "string", format: "binary" },
              },
            },
          },
        };
      }
    }
  }
  SwaggerModule.setup("api/docs", app, doc, {
    swaggerOptions: {
      requestInterceptor: (request: { headers: Record<string, string> }) => {
        request.headers["X-UOLP"] = "1";
        return request;
      },
    },
  });
}

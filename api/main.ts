import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import { DatabaseModule, Errors } from "./shared";
import { IdentityModule } from "./identity";
import { InventoryModule } from "./inventory";
import { CatalogModule } from "./catalog";
@Module({
  imports: [DatabaseModule, IdentityModule, CatalogModule, InventoryModule],
})
class App {}
async function bootstrap() {
  const app = await NestFactory.create(App);
  app.setGlobalPrefix("api");
  app.useGlobalFilters(new Errors());
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          upgradeInsecureRequests: null,
          imgSrc: ["'self'", "blob:", "data:"],
        },
      },
    }),
    cookieParser(),
  );
  app.use(
    "/api",
    (
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      res.set("Cache-Control", "no-store");
      next();
    },
  );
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
  const dir = path.join(__dirname, "../web");
  app.use(express.static(dir));
  app.use(
    (
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (req.method === "GET" && !req.path.startsWith("/api/"))
        res.sendFile(path.join(dir, "index.html"));
      else next();
    },
  );
  app.enableShutdownHooks();
  await app.listen(
    Number(process.env.PORT || 3080),
    process.env.HOST || "127.0.0.1",
  );
}
void bootstrap();

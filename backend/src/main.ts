import { NestFactory } from "@nestjs/core";
import cookieParser from "cookie-parser";
import express from "express";
import helmet from "helmet";
import path from "node:path";
import "reflect-metadata";
import { AppModule } from "./app.module";
import { Errors } from "./common/filters/http-error.filter";
import { setupOpenApi } from "./config/openapi";
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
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
  setupOpenApi(app);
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

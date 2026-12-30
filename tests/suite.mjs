import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { setTimeout as delay } from "node:timers/promises";
const env = process.env;
const url = new URL(env.DATABASE_URL);
if (!["127.0.0.1", "localhost", "db"].includes(url.hostname))
  throw Error("Для тестов нужна локальная БД");
const schema = "test_" + randomBytes(8).toString("hex");
url.searchParams.set("schema", schema);
Object.assign(env, {
  DATABASE_URL: url.toString(),
  PORT: "3189",
  HOST: "127.0.0.1",
  ADMIN_LOGIN: "testadmin",
  ADMIN_PASSWORD: randomBytes(16).toString("hex"),
  JWT_SECRET: randomBytes(36).toString("hex"),
  COOKIE_SECURE: "false",
  TEST_SCHEMA: schema,
});
function run(command, args) {
  const r = spawnSync(command, args, { stdio: "inherit" });
  if (r.status !== 0) throw new Error(command + " завершился с ошибкой");
}
const db = new PrismaClient();
let app;
try {
  run("prisma", [
    "migrate",
    "deploy",
    "--schema",
    "backend/prisma/schema.prisma",
  ]);
  run("node", ["dist/api/seed.js"]);
  app = spawn("node", ["dist/api/main.js"], {
    stdio: ["ignore", "ignore", "inherit"],
  });
  let ready = false;
  for (let i = 0; i < 60; i++) {
    await delay(200);
    if (app.exitCode !== null) throw Error("Не удалось запустить тестовый API");
    try {
      if ((await fetch("http://127.0.0.1:3189/api/auth/me")).status === 401) {
        ready = true;
        break;
      }
    } catch {}
  }
  if (!ready) throw Error("API не отвечает");
  if (process.argv[2] === "browser") run("playwright", ["test"]);
  else
    run("node", [
      "--import",
      "tsx",
      "--test",
      "--test-isolation=none",
      "tests/integration.ts",
    ]);
} finally {
  app?.kill();
  // Only the fresh, randomly generated test namespace is disposable.
  if (/^test_[0-9a-f]{16}$/.test(schema))
    await db.$executeRawUnsafe(
      'DROP SCHEMA IF EXISTS "' + schema + '" CASCADE',
    );
  await db.$disconnect();
}

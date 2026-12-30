import { PrismaClient } from "@prisma/client";
import { hash } from "argon2";
const db = new PrismaClient();
async function seed() {
  if (await db.user.count()) return;
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8 || password.length > 256)
    throw new Error("Задайте ADMIN_PASSWORD от 8 символов");
  await db.user.create({
    data: {
      role: "ADMIN",
      login: (process.env.ADMIN_LOGIN || "admin").trim().toLowerCase(),
      name: "Руководитель",
      hash: await hash(password),
    },
  });
}
seed()
  .catch(() => {
    console.error("Не удалось создать руководителя");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

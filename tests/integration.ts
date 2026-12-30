import { test, after } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
if (
  !process.env.TEST_SCHEMA ||
  new URL(process.env.DATABASE_URL!).searchParams.get("schema") !==
    process.env.TEST_SCHEMA
)
  throw Error("Изолированная схема обязательна");
const db = new PrismaClient();
after(() => db.$disconnect());
import { readFileSync } from "node:fs";
const base = (process.env.TEST_ORIGIN ?? "http://127.0.0.1:3189") + "/api/";
test("OpenAPI сохраняет исходные операции, параметры и схемы", async () => {
  const response = await fetch(base + "docs-json");
  assert.equal(response.status, 200);
  assert.deepEqual(
    await response.json(),
    JSON.parse(readFileSync("tests/contracts/openapi.json", "utf8")),
  );
});
function client() {
  let cookie = "";
  return async (
    path: string,
    data?: unknown,
    status = 201,
    method = data ? "POST" : "GET",
  ) => {
    const multipart = data instanceof FormData;
    const r = await fetch(base + path, {
      method,
      headers: {
        cookie,
        "x-uolp": "1",
        ...(!multipart && data ? { "content-type": "application/json" } : {}),
      },
      body: multipart ? data : JSON.stringify(data),
    });
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie")!.split(";")[0];
    if (r.headers.get("content-type")?.startsWith("image/")) {
      assert.equal(r.status, status);
      return r.arrayBuffer();
    }
    const result = await r.json();
    assert.equal(r.status, status, path + " " + JSON.stringify(result));
    return result;
  };
}
const admin = client(),
  anon = client(),
  manager = client(),
  trader = client();
const password = process.env.ADMIN_PASSWORD!;
const today = "2026-01-01";
const user = { name: "Менеджер", login: "sales", role: "SALES", password };
const supplier = {
  type: "suppliers",
  name: "КФХ",
  inn: "0123456789",
  region: "Алтай",
};
const crop = {
  type: "crops",
  name: "Овёс",
  metrics: [{ name: "Влага", unit: "%", mode: "MAX", norm: "14" }],
};
const point = {
  type: "loading",
  name: "Ток",
  region: "Алтай",
  address: "ул. Полевая",
};
let supplierId: number,
  loadingId: number,
  cropId: number,
  metricId: number,
  stockId: number,
  userId: number;
const initial = () => ({
  supplierId,
  loadingId,
  cropId,
  total: "20",
  price: "100",
  priceDate: today,
});
test("FR11 без сеанса отказ, роли и запрет дублей", async () => {
  await anon("stocks", undefined, 401);
  await admin("auth/login", { login: process.env.ADMIN_LOGIN, password });
  userId = (await admin("users", user)).id;
  await admin("users", user, 400);
  await admin("users", { ...user, login: "other", password: "1234567" }, 400);
  await admin("users", { ...user, login: "trader", role: "TRADER" });
  await manager("auth/login", { login: "sales", password });
  await trader("auth/login", { login: "trader", password });
  await manager("catalog", undefined, 403);
  await manager("stocks", {}, 403);
  await trader("users", undefined, 403);
  await manager("stocks", undefined, 200);
  await manager("stocks?stale=true", undefined, 403);
});
test("FR1–4 справочники, ИНН, нормативы, аудит", async () => {
  supplierId = (await trader("catalog", supplier)).id;
  await trader("catalog", supplier, 400);
  await trader("catalog", { ...point }, 400);
  loadingId = (await trader("catalog", { ...point, supplierId })).id;
  const c = await trader("catalog", crop);
  cropId = c.id;
  metricId = c.metrics[0].id;
  await trader("catalog", { ...crop, name: "овёс" }, 409);
  await trader(
    "catalog",
    { ...crop, metrics: [{ ...crop.metrics[0], norm: "101" }] },
    400,
  );
  await trader(
    "catalog",
    { ...crop, name: "Горох", metrics: [{ ...crop.metrics[0], norm: "101" }] },
    400,
  );
  const d = await trader("catalog", {
    type: "delivery",
    name: "Порт",
    country: "Россия",
    kind: "Морской порт",
  });
  await trader("catalog/delivery/" + d.id, { version: 1 }, 200, "DELETE");
  assert.ok(await db.audit.count({ where: { action: "delivery.delete" } }));
});
test("FR5 первичный ввод, границы и защита карточки", async () => {
  for (const patch of [
    { supplierId: 9999 },
    { price: "0" },
    { priceDate: "2999-01-01" },
    { total: "0.0001" },
    { facts: { [metricId]: "101" } },
  ])
    await trader("stocks", { ...initial(), ...patch }, 400);
  stockId = (await trader("stocks", initial())).id;
  await trader("stocks", initial(), 409);
  const second = await trader("catalog", { ...crop, name: "Рожь" });
  await trader("stocks", { ...initial(), cropId: second.id }, 409);
  await trader("catalog/loading/" + loadingId, { version: 1 }, 409, "DELETE");
  await trader(
    "stocks/" + stockId,
    { action: "edit", version: 1, cropId: second.id },
    400,
  );
  await assert.rejects(
    db.stock.update({ where: { id: stockId }, data: { reserved: 21 } }),
  );
});
test("FR5 и FR12 цена по разным точкам, без частичного сохранения", async () => {
  const p = await trader("catalog", { ...point, supplierId, name: "Ток 2" });
  const command = { ...initial(), loadingId: p.id, price: "131" };
  const warn = await trader("stocks", command, 409);
  assert.equal(warn.code, "PRICE");
  assert.equal(await db.stock.count(), 1);
  await trader("stocks", { ...command, confirmPrice: warn.token });
  const path = "stocks/" + stockId;
  const edit = await trader(path, {
    action: "edit",
    version: 1,
    facts: { [metricId]: "15" },
  });
  assert.equal(edit.price, "100");
  const updated = await trader(path, {
    action: "receive",
    total: "50",
    version: 2,
  });
  assert.equal(updated.total, "50");
  assert.equal(updated.price, "100");
  assert.deepEqual(updated.facts, {});
  const change = {
    action: "receive",
    total: "65",
    version: 3,
    price: "200",
    priceDate: "2026-01-02",
  };
  const alert = await trader(path, change, 409);
  await trader(path, { ...change, confirmPrice: alert.token });
  const card = await manager(path, undefined, 200);
  assert.equal(card.movements.length, 4);
  assert.equal(card.movements[0].oldPrice, "100");
  assert.equal(card.movements[0].price, "200");
  assert.equal(card.movements[2].snapshot.facts[metricId], "15");
  assert.equal(
    (await trader("stocks?from=2026-01-02&to=2026-01-02", undefined, 200))
      .length,
    1,
  );
  await trader("stocks?from=2026-01-02&to=2026-01-01", undefined, 400);
});
test("FR16 актуализация и запрет роста, конкурирующие корректировки", async () => {
  const path = "stocks/" + stockId;
  await db.stock.update({
    where: { id: stockId },
    data: { confirmedAt: new Date(0) },
  });
  assert.equal((await trader("stocks?stale=true", undefined, 200)).length, 1);
  for (const [total, reason] of [
    ["66", "x"],
    ["-1", "x"],
    ["3", " "],
  ])
    await trader(path, { action: "adjust", version: 4, total, reason }, 400);
  const people = [admin, trader];
  const results = await Promise.allSettled(
    people.map((c, i) =>
      c(path, {
        action: "adjust",
        version: 4,
        total: String(30 + i),
        reason: "Сверка",
      }),
    ),
  );
  assert.equal(results.filter((x) => x.status === "fulfilled").length, 1);
  assert.match(
    String(
      (results.find((x) => x.status === "rejected") as PromiseRejectedResult)
        .reason,
    ),
    /изменена/,
  );
  assert.equal(
    await db.movement.count({ where: { stockId, kind: "adjust" } }),
    1,
  );
  assert.equal((await trader("stocks?stale=true", undefined, 200)).length, 0);
  await trader(path, { version: 5, action: "confirm" });
});
test("FR5 проверка реального формата, приватность фото и замена", async () => {
  const path = "stocks/" + stockId;
  function file(bytes: Uint8Array<ArrayBuffer>) {
    const form = new FormData();
    form.append("payload", JSON.stringify({ action: "edit", version: 6 }));
    form.append(
      "photos",
      new Blob([bytes], { type: "image/png" }),
      "photo.png",
    );
    return form;
  }
  await trader(path, file(new Uint8Array([0, 1, 2])), 400);
  await trader(path, file(new Uint8Array(10485761)), 413);
  const png = await sharp({
    create: { width: 10, height: 10, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const boundary = new Uint8Array(10485760);
  boundary.set(png);
  await trader(path, file(boundary));
  const key = (await trader(path, undefined, 200)).photos[0].id;
  await anon("stocks/photos/" + key, undefined, 401);
  await manager("stocks/photos/" + key, undefined, 200);
  await trader(path, { action: "receive", total: "10", version: 7 });
  assert.equal(await db.photo.count(), 0);
});
test("FR2 архив сохраняет историю, запрещает пополнение", async () => {
  await trader(
    "catalog/loading/" + loadingId,
    { ...point, supplierId, version: 1, archived: true },
    200,
    "PUT",
  );
  await trader(
    "stocks/" + stockId,
    { action: "receive", version: 8, total: "50" },
    400,
  );
  assert.equal(
    (await manager("stocks/" + stockId, undefined, 200)).movements.length,
    8,
  );
});
test("FR11 пять ошибок, истечение блокировки и простой 8 часов", async () => {
  const c = client();
  for (let n = 1; n <= 5; n++)
    await c(
      "auth/login",
      { login: "sales", password: "incorrect" },
      n === 5 ? 429 : 401,
    );
  await c("auth/login", { login: "sales", password }, 429);
  const u = await db.user.findUniqueOrThrow({ where: { id: userId } });
  assert.ok(u.lockedUntil && +u.lockedUntil > Date.now() + 890000);
  await db.user.update({
    where: { id: userId },
    data: { lockedUntil: new Date(0) },
  });
  await c("auth/login", { login: "sales", password });
  await db.session.updateMany({
    where: { userId },
    data: { lastSeen: new Date(Date.now() - 28800001) },
  });
  await c("auth/me", undefined, 401);
  await c("auth/login", { login: "sales", password });
  await admin(
    "users/" + userId,
    { ...user, enabled: false, version: 1 },
    200,
    "PUT",
  );
  await c("stocks", undefined, 401);
  await c("auth/login", { login: "sales", password }, 401);
});
test("FR11 выход отзывает cookie, JSON не содержит данных сеанса, запрос без защитного заголовка отклоняется", async () => {
  const c = client();
  const u = await c("auth/login", { login: "trader", password });
  const me = await c("auth/me", undefined, 200);
  for (const x of [u, me])
    for (const field of ["sid", "hash", "token", "password"])
      assert.equal(field in x, false);
  await c("auth/logout", {});
  await c("auth/me", undefined, 401);
  const unsafe = await fetch(base + "auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ login: "trader", password }),
  });
  assert.equal(unsafe.status, 403);
});
test("FR2 и FR6 нулевая карточка освобождает склад и сохраняет историю", async () => {
  const p = await trader("catalog", {
    ...point,
    supplierId,
    name: "Склад смены культуры",
  });
  const first = await trader("stocks", {
    ...initial(),
    loadingId: p.id,
    price: "200",
  });
  await trader("stocks/" + first.id, {
    action: "adjust",
    version: 1,
    total: "0",
    reason: "Нет товара",
  });
  const second = await trader("catalog", { ...crop, name: "Пшено" });
  await trader("stocks", { ...initial(), loadingId: p.id, cropId: second.id });
  await trader(
    "stocks/" + first.id,
    { action: "receive", version: 2, total: "1" },
    409,
  );
  const old = await trader("stocks/" + first.id, undefined, 200);
  assert.equal(old.total, "0");
  assert.equal(old.movements.length, 2);
});
test("FR12 подтверждение привязано к пользователю и сумме, новая цена не меняет дату сверки", async () => {
  const p = await trader("catalog", {
    ...point,
    supplierId,
    name: "Проверка цены",
  });
  const row = await trader("stocks", {
    ...initial(),
    loadingId: p.id,
    price: "200",
  });
  const path = "stocks/" + row.id;
  const cmd = { action: "edit", version: 1, price: "400", priceDate: today };
  const alert = await trader(path, cmd, 409);
  await admin(path, { ...cmd, confirmPrice: alert.token }, 409);
  await trader(path, { ...cmd, price: "500", confirmPrice: alert.token }, 409);
  const edited = await trader(path, { ...cmd, confirmPrice: alert.token });
  assert.equal(edited.confirmedAt, row.confirmedAt);
  assert.equal(edited.price, "400");
});
test("FR5 JPEG сохраняется в карточке и доступен после завершения записи", async () => {
  const spot = await trader("catalog", {
    ...point,
    supplierId,
    name: "Склад с фото",
  });
  const image = await sharp({
    create: { width: 16, height: 12, channels: 3, background: "green" },
  })
    .jpeg()
    .toBuffer();
  const form = new FormData();
  form.append(
    "payload",
    JSON.stringify({ ...initial(), loadingId: spot.id, price: "400" }),
  );
  form.append(
    "photos",
    new Blob([Uint8Array.from(image)], { type: "image/jpeg" }),
    "stock.jpg",
  );
  const row = await trader("stocks", form);
  const card = await trader("stocks/" + row.id, undefined, 200);
  assert.equal(card.photos.length, 1);
  const data = await trader(
    "stocks/photos/" + card.photos[0].id,
    undefined,
    200,
  );
  const info = await sharp(Buffer.from(data)).metadata();
  assert.equal(info.format, "jpeg");
  assert.equal(info.width, 16);
  assert.equal(info.height, 12);
});

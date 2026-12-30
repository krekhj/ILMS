import { test, expect, Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
const password = process.env.ADMIN_PASSWORD!;
const db = new PrismaClient();
test.beforeAll(() => {
  if (
    !process.env.TEST_SCHEMA ||
    new URL(process.env.DATABASE_URL!).searchParams.get("schema") !==
      process.env.TEST_SCHEMA
  )
    throw Error("Нужна временная схема");
});
test.afterAll(() => db.$disconnect());
async function login(p: Page) {
  await p.goto("/");
  await p.getByPlaceholder("Например, d.petrov…").fill("testadmin");
  await p.getByPlaceholder("Введите пароль…").fill(password);
  await p.getByRole("button", { name: "Войти" }).click();
  await expect(
    p.getByRole("heading", { name: "Остатки", exact: true }),
  ).toBeVisible();
}
const shot = async (p: Page, id: string) => {
  await p.evaluate(() => {
    window.scrollTo(0, 0);
    return document.fonts.ready;
  });
  await p.screenshot({
    path: "output/playwright/" + id + ".png",
    fullPage: true,
  });
};
test("Вход, ошибка, сохранение логина и выход", async ({ page: p }) => {
  await p.goto("/");
  await expect(p.getByText("Вход в систему")).toBeVisible();
  await shot(p, "login");
  await p.getByPlaceholder("Например, d.petrov…").fill("testadmin");
  await p.getByPlaceholder("Введите пароль…").fill("incorrect");
  await p.getByRole("button", { name: "Войти" }).click();
  await expect(p.getByRole("alert")).toContainText("Неверный логин или пароль");
  await expect(p.getByPlaceholder("Например, d.petrov…")).toHaveValue(
    "testadmin",
  );
  await p.getByPlaceholder("Введите пароль…").fill(password);
  await p.getByRole("button", { name: "Войти" }).click();
  await p.getByTitle("Выйти").click();
  await expect(p.getByText("Вход в систему")).toBeVisible();
});
test("Справочники, учёт, цена, журнал и сверка", async ({ page: p }) => {
  const button = (name: string) =>
    p.getByRole("button", { name, exact: true }).click();
  const link = (name: string) =>
    p.getByRole("link", { name, exact: true }).click();
  const fill = (name: string, value: string) =>
    p.getByLabel(name, { exact: true }).fill(value);
  await login(p);
  await link("Справочники");
  await button("Добавить");
  await fill("Наименование *", "КФХ «Колос»");
  await fill("Регион *", "Алтайский край");
  await fill("ИНН *", "2209004411");
  await fill("Телефон", "+7 913 222-14-50");
  await button("Сохранить");
  await expect(p.getByText("КФХ «Колос»", { exact: true })).toBeVisible();
  await link("Точки погрузки");
  await button("Добавить точку");
  await fill("Наименование *", "Элеватор Рубцовск");
  await p.getByLabel("Поставщик *").selectOption({ label: "КФХ «Колос»" });
  await fill("Регион, район *", "Алтайский край");
  await fill("Адрес *", "ул. Полевая, 2");
  await button("Сохранить");
  await expect(p.getByText("Элеватор Рубцовск")).toBeVisible();
  await link("Точки доставки");
  await button("Добавить точку");
  await fill("Наименование *", "Забайкальск");
  await button("Сохранить");
  await expect(p.getByText("Забайкальск")).toBeVisible();
  await link("Номенклатура");
  await button("+ Товар");
  await fill("Наименование *", "Пшеница 3 класса");
  await button("+ Добавить показатель");
  await fill("name 1", "Влажность");
  await fill("norm 1", "14");
  await button("Сохранить");
  await expect(
    p.getByRole("heading", { name: "Пшеница 3 класса" }),
  ).toBeVisible();
  await fill("norm 1", "13");
  await button("Сохранить");
  await expect
    .poll(async () => (await db.metric.findFirst())?.norm.toString())
    .toBe("13");
  await expect(p.locator("form.editor")).toHaveAttribute("data-version", "2");
  await fill("norm 1", "14");
  await button("Сохранить");
  await expect
    .poll(async () => (await db.metric.findFirst())?.norm.toString())
    .toBe("14");
  await expect(p.locator("form.editor")).toHaveAttribute("data-version", "3");
  await shot(p, "crop");
  await link("Остатки");
  await link("Добавить позицию");
  for (const field of ["Культура *", "Поставщик *", "Точка погрузки *"])
    await p
      .getByRole("combobox", { name: field, exact: true })
      .selectOption({ index: 1 });
  await fill("Начальный остаток, т *", "20");
  await fill("Закупочная цена, ₽/т *", "15000");
  await fill("Влажность", "101");
  await button("Добавить позицию");
  await expect(p.getByRole("alert")).toContainText("от 0 до 100");
  await fill("Влажность", "14,6");
  await expect(p.getByText("+0,6 п. п.")).toBeVisible();
  await shot(p, "add");
  await button("Добавить позицию");
  await expect(p.getByText("Текущий остаток")).toBeVisible();
  await link("Пополнить остаток");
  await fill("Новый объём, т *", "50");
  await p.locator("input[name=price]").fill("21000");
  await button("Пополнить остаток");
  await expect(p.getByRole("dialog")).toContainText("40.00 %");
  await button("Подтвердить цену");
  await expect(p.getByText("20,000 → 50,000")).toBeVisible();
  await shot(p, "card");
  await link("Исправить сведения об остатке");
  await p.locator("input[name=price]").fill("21500");
  const latest = await db.stock.findFirstOrThrow();
  const concurrent = await p.request.post("/api/stocks/" + latest.id, {
    headers: { "X-UOLP": "1" },
    data: {
      action: "edit",
      version: latest.version,
      price: "21200",
      priceDate: "2026-01-02",
    },
  });
  expect(concurrent.ok()).toBeTruthy();
  await button("Сохранить");
  await expect(p.getByRole("alert")).toContainText("уже изменена");
  await expect(p.locator("input[name=price]")).toHaveValue("21500");
  expect((await db.stock.findFirstOrThrow()).price.toString()).toBe("21200");
  await link("Остатки");
  await p.setViewportSize({ width: 1366, height: 768 });
  await expect(
    p.getByRole("cell", { name: "Элеватор Рубцовск" }),
  ).toBeVisible();
  await shot(p, "stocks");
  const product = p.getByRole("columnheader", { name: "Товар", exact: true });
  await expect(product.locator("svg")).toBeVisible({ timeout: 1500 });
  await product.getByRole("button").click();
  await expect(product).toHaveAttribute("aria-sort", "ascending");
  await product.getByRole("button").click();
  await expect(product).toHaveAttribute("aria-sort", "descending");
  expect(
    await p
      .locator("tbody tr")
      .first()
      .evaluate((row) => row.clientHeight),
  ).toBeLessThanOrEqual(60);
  expect(
    await p
      .locator(".table")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await p.getByLabel("Поиск").fill("несуществующий товар");
  await expect(p.getByText("По выбранным условиям данных нет")).toBeVisible();
  await p.getByLabel("Поиск").clear();
  await db.stock.updateMany({
    data: { confirmedAt: new Date(Date.now() - 9 * 86400000) },
  });
  await p.reload();
  await p.getByRole("link", { name: /Актуализация/ }).click();
  await button("Корректировать");
  await p.locator("input[name=total]").fill("45");
  await p.locator("input[name=reason]").fill("Продано поставщиком");
  await expect(p.getByRole("dialog")).toHaveCSS("padding", "18px");
  await shot(p, "adjust");
  await button("Сохранить корректировку");
  await expect(p.getByRole("dialog")).toHaveCount(0);
  await expect(p.getByText("По выбранным условиям данных нет")).toBeVisible();
  await link("Остатки");
  await expect(p.getByText("45,000", { exact: true }).first()).toBeVisible();
});
test("Руководитель создаёт и отключает менеджера", async ({ page: p }) => {
  await login(p);
  await p.getByRole("link", { name: "Пользователи" }).click();
  await p.getByRole("button", { name: "Новый пользователь" }).click();
  await p.getByLabel("ФИО *").fill("Иванова Анна");
  await p.getByLabel("Логин *").fill("manager");
  await p.locator("input[name=password]").fill(password);
  await p.locator("input[value=SALES]").check();
  await p.getByRole("button", { name: "Создать пользователя" }).click();
  await p.getByRole("button", { name: "Отключить" }).click();
  await expect(p.getByText("Отключена")).toBeVisible();
  await shot(p, "users");
});
test("Архив культуры с нормативами и восстановление", async ({ page: p }) => {
  await login(p);
  await p.getByRole("link", { name: "Справочники" }).click();
  await p.getByRole("link", { name: "Номенклатура" }).click();
  await p.getByRole("button", { name: "+ Товар" }).click();
  await p.getByLabel("Наименование *").fill("Архивная культура");
  await p.getByRole("button", { name: "+ Добавить показатель" }).click();
  await p.getByLabel("name 1").fill("Влага");
  await p.getByLabel("norm 1").fill("12");
  await p.getByRole("button", { name: "Сохранить", exact: true }).click();
  await p.getByRole("button", { name: /Архивная культура/ }).click();
  await p.getByRole("button", { name: "В архив", exact: true }).click();
  await expect(
    p.getByRole("button", { name: /Архивная культура/ }),
  ).toHaveCount(0);
  await p.getByRole("button", { name: "Показать архив" }).click();
  await p.getByRole("button", { name: /Архивная культура/ }).click();
  await p.getByRole("button", { name: "Восстановить" }).click();
  await expect
    .poll(
      async () =>
        (await db.crop.findFirst({ where: { name: "Архивная культура" } }))
          ?.archived,
    )
    .toBe(false);
});

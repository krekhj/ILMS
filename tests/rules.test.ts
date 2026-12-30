import test from "node:test";
import assert from "node:assert/strict";
import {
  quantity,
  adjust,
} from "../backend/src/modules/inventory/domain/quantity";
import {
  priceAlert,
  resolvePurchasePrice,
  percentDifference,
  priceDay,
} from "../backend/src/modules/purchase-prices/domain/price";
import { isStale } from "../backend/src/modules/inventory/domain/freshness";
import { actual } from "../backend/src/modules/quality-metrics/domain/actual";
test("FR5 разрешает килограмм, запрещает ноль, экспоненту, лишнюю точность", () => {
  assert.equal(quantity("0.001").toString(), "0.001");
  for (const v of ["0", "-1", "1e2", "0.0001", "NaN", "1.0000"])
    assert.throws(() => quantity(v));
});
test("FR12 изменение ровно на 30 процентов допустимо в обе стороны", () => {
  for (const v of ["70", "130"]) assert.equal(priceAlert("100", v), false);
  for (const v of ["69.99", "130.01"]) assert.equal(priceAlert("100", v), true);
});
test("FR16 на границе семи дней ещё свежий", () => {
  const now = new Date("2026-01-08Z");
  assert.equal(isStale(new Date("2026-01-01Z"), now), false);
  assert.equal(isStale(new Date("2025-12-31T23:59:59.999Z"), now), true);
});
test("FR6 и 16 запрещают рост, отрицательное количество, нехватку под резерв и пустую причину", () => {
  assert.equal(adjust("20", "0", "0", "продано").toString(), "0");
  for (const [next, reason] of [
    ["21", "тест"],
    ["-1", "тест"],
    ["3", "тест"],
    ["10", "   "],
  ])
    assert.throws(() => adjust("20", "4", next, reason));
});
test("FR4 проценты и заданные пределы обязательны независимо от нормы", () => {
  const m = { unit: "%", name: "Влажность", min: null, max: null };
  assert.equal(actual("100", m), "100");
  for (const v of ["100.1", "-0.1"]) assert.throws(() => actual(v, m));
  assert.throws(() => actual("15", { ...m, max: "14" }));
});
test("FR12 действительная календарная дата не позже московского дня", () => {
  const now = new Date("2026-01-01T22:00Z");
  assert.equal(priceDay("2026-01-02", now).getUTCDate(), 2);
  for (const day of ["2025-02-29", "2026-01-03", ""])
    assert.throws(() => priceDay(day, now));
});
test("FR12 прежняя цена сохраняет дату при пополнении, исправление даты попадает в историю", () => {
  const now = new Date("2026-03-08T10:00:00Z");
  const old = { price: "100", priceDate: new Date("2026-03-02Z") };
  const receipt = resolvePurchasePrice(
    { action: "receive", price: "100.00", priceDate: "2026-03-08" },
    old,
    now,
  );
  assert.equal(receipt.priceChanged, false);
  assert.equal(receipt.priceDate, old.priceDate);
  const correction = resolvePurchasePrice(
    { action: "edit", priceDate: "2026-03-03" },
    old,
    now,
  );
  assert.equal(correction.priceChanged, true);
  assert.equal(correction.amountChanged, false);
  assert.throws(() =>
    resolvePurchasePrice({ price: "0", priceDate: "2026-03-01" }, null, now),
  );
  assert.equal(percentDifference("125", "80"), "36.00");
});

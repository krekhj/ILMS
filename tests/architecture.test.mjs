import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";

test("NestJS separates application, modules, controllers and providers", () => {
  const root = "backend/src";
  assert.ok(existsSync(root + "/app.module.ts"));
  for (const name of ["auth", "users", "catalog", "inventory"]) {
    for (const part of ["controller", "service", "module"])
      assert.ok(
        existsSync(root + "/modules/" + name + "/" + name + "." + part + ".ts"),
        name + " " + part,
      );
  }
});
test("FSD slices have a public entry point", () => {
  for (const layer of ["pages", "widgets", "features", "entities", "shared"]) {
    const dir = "frontend/src/" + layer;
    for (const slice of readdirSync(dir, { withFileTypes: true }).filter(
      (item) => item.isDirectory(),
    ))
      assert.ok(
        existsSync(dir + "/" + slice.name + "/index.ts"),
        layer + "/" + slice.name,
      );
  }
});

import { checkImport } from "../tools/fsd-rule.mjs";
test("Границы FSD защищают слои, публичные API и типы @x", () => {
  const form = "features/edit-user/ui/Form.tsx";
  assert.equal(checkImport(form, "../api/save"), undefined);
  assert.equal(checkImport(form, "@/entities/user"), undefined);
  for (const invalid of [
    "@/pages/users",
    "@/features/upload-photo",
    "@/entities/user/model/user",
    "../../../entities/user/model/user",
  ])
    assert.ok(checkImport(form, invalid));
  const stock = "entities/stock/model/types.ts";
  assert.equal(
    checkImport(stock, "@/entities/catalog/@x/stock", true),
    undefined,
  );
  assert.ok(checkImport(stock, "@/entities/catalog/@x/stock"));
  assert.ok(checkImport(stock, "@/entities/catalog/@x/other", true));
});
import { ESLint } from "eslint";
test("ESLint проверяет типы в динамическом import()", async () => {
  const [result] = await new ESLint().lintText(
    'export type T=import("@/entities/user/model/user").User;',
    { filePath: "frontend/src/features/edit-user/model/example.ts" },
  );
  assert.ok(result.messages.some((m) => m.ruleId === "fsd/boundaries"));
});

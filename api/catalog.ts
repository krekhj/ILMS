import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  Injectable,
  Module,
  Param,
  ParseIntPipe,
  Post,
  Put,
} from "@nestjs/common";
import { z } from "zod";
import Decimal from "decimal.js";
import {
  Actor,
  BodySpec,
  Db,
  Principal,
  Tx,
  Writers,
  audit,
  id,
  matchVersion,
  name,
  revision,
} from "./shared";
import { actual, Invalid } from "./rules";
const common = {
  name,
  archived: z.boolean().default(false),
  version: id.optional(),
};
const text = z.string().trim().max(250).default("");
const decimal = z.string().regex(/^-?\d{1,12}(\.\d{1,6})?$/, "Укажите число");
const metric = z.strictObject({
  id: id.optional(),
  name,
  unit: name,
  mode: z.enum(["MIN", "MAX", "BAND"]),
  norm: decimal,
  min: decimal.nullable().default(null),
  max: decimal.nullable().default(null),
  tolerance: decimal.default("0"),
});
const entries = z.discriminatedUnion("type", [
  z.strictObject({
    ...common,
    type: z.literal("suppliers"),
    region: name,
    inn: z.string().regex(/^\d{10}(\d{2})?$/, "Укажите 10 или 12 цифр"),
    contact: text,
    phone: text,
    email: z.union([z.email(), z.literal("")]).default(""),
  }),
  z.strictObject({
    ...common,
    type: z.literal("loading"),
    supplierId: id,
    region: name,
    address: name,
  }),
  z.strictObject({
    ...common,
    type: z.literal("delivery"),
    kind: name,
    country: name,
  }),
  z.strictObject({
    ...common,
    type: z.literal("crops"),
    metrics: z.array(metric),
  }),
]);
type Entry = z.infer<typeof entries>;
const include = {
  metrics: { where: { retired: false }, orderBy: { id: "asc" as const } },
};
function getRow(tx: Tx, type: Entry["type"], id: number) {
  const where = { id };
  switch (type) {
    case "suppliers":
      return tx.supplier.findUniqueOrThrow({ where });
    case "loading":
      return tx.loading.findUniqueOrThrow({ where });
    case "delivery":
      return tx.delivery.findUniqueOrThrow({ where });
    case "crops":
      return tx.crop.findUniqueOrThrow({ where, include });
  }
}
function checkMetrics(metrics: z.infer<typeof metric>[]) {
  const names = new Set<string>(),
    ids = new Set<number>();
  for (const m of metrics) {
    if (names.has(m.name.toLowerCase()) || (m.id && ids.has(m.id)))
      throw new Invalid("Показатели не должны повторяться");
    names.add(m.name.toLowerCase());
    if (m.id) ids.add(m.id);
    actual(m.norm, m);
    if (
      m.unit === "%" &&
      [m.min, m.max].some(
        (x) => x !== null && (new Decimal(x).lt(0) || new Decimal(x).gt(100)),
      )
    )
      throw new Invalid("Пределы процента — от 0 до 100");
    if (new Decimal(m.tolerance).lt(0))
      throw new Invalid("Допуск не может быть отрицательным");
  }
}
async function saveEntry(tx: Tx, entry: Entry, key?: number) {
  const where = { id: key };
  const common = {
    name: entry.name,
    archived: entry.archived,
    version: key ? entry.version! + 1 : 1,
  };
  switch (entry.type) {
    case "suppliers": {
      const { inn, contact, phone, email, region } = entry;
      const found = await tx.supplier.findUnique({ where: { inn } });
      if (found && found.id !== key)
        throw new Invalid(
          "Поставщик с таким ИНН уже есть — " + found.name,
          "inn",
        );
      const data = { ...common, inn, contact, phone, email, region };
      return key
        ? tx.supplier.update({ where, data })
        : tx.supplier.create({ data });
    }
    case "loading": {
      const { region, address, supplierId } = entry;
      const old = key ? await tx.loading.findUnique({ where }) : null;
      if (old?.supplierId !== supplierId) {
        if (old && (await tx.stock.count({ where: { loadingId: key } })))
          throw new Invalid(
            "У точки есть остатки. Изменить поставщика нельзя",
            "supplierId",
          );
        if (
          !(await tx.supplier.findFirst({
            where: { id: supplierId, archived: false },
          }))
        )
          throw new Invalid("Выберите действующего поставщика", "supplierId");
      }
      const data = { ...common, region, address, supplierId };
      return key
        ? tx.loading.update({ where, data })
        : tx.loading.create({ data });
    }
    case "delivery": {
      const data = { ...common, kind: entry.kind, country: entry.country };
      return key
        ? tx.delivery.update({ where, data })
        : tx.delivery.create({ data });
    }
    case "crops": {
      checkMetrics(entry.metrics);
      const crop = key
        ? await tx.crop.update({ where, data: common })
        : await tx.crop.create({ data: common });
      const cropId = crop.id;
      await tx.metric.updateMany({
        where: {
          cropId,
          id: { notIn: entry.metrics.flatMap((m) => (m.id ? [m.id] : [])) },
        },
        data: { retired: true },
      });
      for (const { id: metricId, ...m } of entry.metrics) {
        if (metricId) {
          const previous = await tx.metric.findUniqueOrThrow({
            where: { id: metricId, cropId, retired: false },
          });
          if (previous.unit === m.unit) {
            await tx.metric.update({ where: { id: metricId }, data: m });
            continue;
          }
          await tx.metric.update({
            where: { id: metricId },
            data: { retired: true },
          });
        }
        await tx.metric.create({ data: { ...m, cropId } });
      }
      return tx.crop.findUniqueOrThrow({ where: { id: cropId }, include });
    }
  }
}
@Injectable()
class CatalogService {
  constructor(private db: Db) {}
  async list() {
    const orderBy = { name: "asc" as const };
    const [suppliers, loading, delivery, crops] = await this.db.$transaction([
      this.db.supplier.findMany({ orderBy }),
      this.db.loading.findMany({ orderBy }),
      this.db.delivery.findMany({ orderBy }),
      this.db.crop.findMany({ orderBy, include }),
    ]);
    return { suppliers, loading, delivery, crops };
  }
  save(user: Principal, entry: Entry, key?: number) {
    return this.db.write(user, async (tx) => {
      const old = key ? await getRow(tx, entry.type, key) : null;
      if (old) matchVersion(old, entry.version);
      const row = await saveEntry(tx, entry, key);
      await audit(tx, user.id, entry.type + (key ? ".edit" : ".create"), {
        old,
        row,
      });
      return row;
    });
  }
  remove(user: Principal, type: Entry["type"], id: number, version: number) {
    return this.db.write(user, async (tx) => {
      const old = await getRow(tx, type, id);
      matchVersion(old, version);
      const used =
        type === "suppliers"
          ? await tx.loading.count({ where: { supplierId: id } })
          : type === "loading"
            ? await tx.stock.count({ where: { loadingId: id } })
            : type === "crops"
              ? await tx.stock.count({ where: { cropId: id } })
              : 0;
      if (used)
        throw new ConflictException({
          code: "USED",
          message: "Запись уже используется. Переведите её в архив",
        });
      const where = { id };
      if (type === "suppliers") await tx.supplier.delete({ where });
      else if (type === "delivery") await tx.delivery.delete({ where });
      else if (type === "loading") await tx.loading.delete({ where });
      else await tx.crop.delete({ where });
      await audit(tx, user.id, type + ".delete", old);
      return { ok: true };
    });
  }
}
@Writers()
@Controller("catalog")
class CatalogController {
  constructor(private service: CatalogService) {}
  @Get() list() {
    return this.service.list();
  }
  @Post() @BodySpec(entries) add(
    @Actor() user: Principal,
    @Body() body: unknown,
  ) {
    return this.service.save(user, entries.parse(body));
  }
  @Put(":type/:id") @BodySpec(entries) edit(
    @Actor() user: Principal,
    @Param("type") type: string,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
  ) {
    const entry = entries.parse(body);
    if (type !== entry.type) throw new Invalid("Проверьте тип записи");
    return this.service.save(user, entry, id.parse(key));
  }
  @Delete(":type/:id") @BodySpec(revision) remove(
    @Actor() user: Principal,
    @Param("type") type: string,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
  ) {
    return this.service.remove(
      user,
      z.enum(["suppliers", "loading", "delivery", "crops"]).parse(type),
      id.parse(key),
      revision.parse(body).version,
    );
  }
}
@Module({ controllers: [CatalogController], providers: [CatalogService] })
export class CatalogModule {}

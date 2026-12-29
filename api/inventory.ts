import { createHmac, randomBytes } from "node:crypto";
import {
  Body,
  ConflictException,
  ForbiddenException,
  Controller,
  Get,
  Injectable,
  Module,
  Param,
  ParseIntPipe,
  Post,
  Query,
  Res,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { ApiConsumes, ApiQuery } from "@nestjs/swagger";
import { Prisma, Stock } from "@prisma/client";
import { Response } from "express";
import { z } from "zod";
import {
  actual,
  adjust,
  Invalid,
  isStale,
  priceAlert,
  priceDay,
  quantity,
} from "./rules";
import {
  Actor,
  BodySpec,
  Db,
  Principal,
  Tx,
  Writers,
  id,
  json,
  matchVersion,
} from "./shared";
import { decodePhotos } from "./photos";
const D = Prisma.Decimal;
const values = {
  price: z
    .string()
    .regex(/^\d{1,16}(\.\d{1,2})?$/, "Укажите цену с точностью до копейки")
    .optional(),
  priceDate: z.string().optional(),
  confirmPrice: z.string().max(80).optional(),
  facts: z.record(z.string().regex(/^\d+$/), z.string().max(30)).optional(),
  cropVersion: id.optional(),
};
const initial = z.strictObject({
  ...values,
  price: values.price.unwrap(),
  priceDate: z.iso.date(),
  supplierId: id,
  loadingId: id,
  cropId: id,
  total: z.string(),
});
const change = z.discriminatedUnion("action", [
  z.strictObject({
    ...values,
    action: z.literal("receive"),
    version: id,
    total: z.string(),
  }),
  z.strictObject({ ...values, action: z.literal("edit"), version: id }),
  z.strictObject({
    action: z.literal("adjust"),
    version: id,
    total: z.string(),
    reason: z.string().trim().min(1, "Укажите причину корректировки").max(1000),
  }),
  z.strictObject({ action: z.literal("confirm"), version: id }),
]);
type Initial = z.infer<typeof initial>;
type Change = z.infer<typeof change>;
type Input = Initial | Change;
const listInclude = {
  loading: {
    include: {
      supplier: {
        select: { id: true, name: true, region: true, archived: true },
      },
    },
  },
  crop: {
    include: { metrics: { where: { retired: false }, orderBy: { id: "asc" } } },
  },
  photos: { select: { id: true } },
} satisfies Prisma.StockInclude;
function present<T extends Stock>(row: T) {
  return {
    ...row,
    available: row.total.minus(row.reserved),
    stale: isStale(row.confirmedAt),
  };
}
const confirmationKey = randomBytes(32);
async function resolvePrice(
  actorId: number,
  tx: Tx,
  input: Input,
  previous: Stock | null,
  supplierId: number,
  cropId: number,
) {
  const fields: { price?: string; priceDate?: string; confirmPrice?: string } =
    "action" in input &&
    (input.action === "adjust" || input.action === "confirm")
      ? {}
      : input;
  const price =
    fields.price !== undefined ? new D(fields.price) : previous?.price;
  if (!price || !price.gt(0))
    throw new Invalid("Цена должна быть больше нуля", "price");
  const changed = !previous || !price.eq(previous.price);
  const correctDate =
    "action" in input &&
    input.action === "edit" &&
    fields.priceDate !== undefined;
  const priceDate =
    changed || correctDate
      ? priceDay(fields.priceDate ?? "")
      : previous.priceDate;
  if (changed) {
    const last = await tx.movement.findFirst({
      where: { priceChanged: true, stock: { cropId, loading: { supplierId } } },
      orderBy: { id: "desc" },
    });
    if (last && priceAlert(last.price.toFixed(), price.toFixed())) {
      const token = createHmac("sha256", confirmationKey)
        .update([actorId, last.id, price.toFixed(2)].join("/"))
        .digest("hex");
      if (fields.confirmPrice !== token)
        throw new ConflictException({
          code: "PRICE",
          token,
          message:
            "Цена отличается от предыдущей (" +
            last.price.toFixed(2) +
            " ₽) на " +
            price
              .minus(last.price)
              .abs()
              .times(100)
              .div(last.price)
              .toFixed(2) +
            " %. Проверьте, нет ли опечатки.",
        });
    }
  }
  return {
    price,
    priceDate,
    priceChanged: changed || +priceDate !== +previous!.priceDate,
  };
}
function volume(input: Input, previous: Stock | null) {
  const reserved = previous?.reserved ?? new D(0);
  if ("action" in input && input.action === "adjust")
    return new D(
      adjust(
        previous!.total.toFixed(),
        reserved.toFixed(),
        input.total,
        input.reason,
      ).toFixed(),
    );
  if (!("total" in input)) return previous!.total;
  const n = new D(quantity(input.total).toFixed());
  if (n.lt(reserved)) throw new Invalid("Новый объём меньше резерва", "total");
  return n;
}
@Injectable()
class InventoryService {
  constructor(private db: Db) {}
  async list(query: unknown, user: Principal) {
    const { from, to, stale } = z
      .strictObject({
        from: z.iso.date().optional(),
        to: z.iso.date().optional(),
        stale: z.enum(["true", "false"]).optional(),
      })
      .parse(query);
    if (stale === "true" && user.role === "SALES")
      throw new ForbiddenException("Недостаточно прав для этого действия");
    if (from && to && from > to)
      throw new Invalid(
        "Дата начала периода не может быть позже даты окончания",
        "from",
      );
    const rows = await this.db.stock.findMany({
      where: {
        priceDate: {
          gte: from ? new Date(from) : undefined,
          lte: to ? new Date(to) : undefined,
        },
      },
      include: {
        ...listInclude,
        loading: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
                region: true,
                archived: true,
                phone: user.role !== "SALES",
              },
            },
          },
        },
      },
      orderBy: { id: "desc" },
    });
    return rows.map(present).filter((r) => stale !== "true" || r.stale);
  }
  async detail(key: number) {
    const row = await this.db.stock.findUniqueOrThrow({
      where: { id: key },
      include: {
        ...listInclude,
        movements: {
          include: { actor: { select: { name: true } } },
          orderBy: { id: "desc" },
        },
      },
    });
    return present(row);
  }
  async photo(id: number) {
    return this.db.photo.findUniqueOrThrow({ where: { id } });
  }
  async write(
    actor: Principal,
    input: Input,
    files: Express.Multer.File[],
    key?: number,
  ) {
    const kind = "action" in input ? input.action : "create";
    if (files.length && (kind === "confirm" || kind === "adjust"))
      throw new Invalid(
        "Фотографии добавляются при исправлении или пополнении",
      );
    const photos = await decodePhotos(files);
    return this.db.write(actor, async (tx) => {
      const old = key
        ? await tx.stock.findUniqueOrThrow({ where: { id: key } })
        : null;
      if (old && "version" in input) matchVersion(old, input.version);
      const { loadingId, cropId } = "loadingId" in input ? input : old!;
      const loading = await tx.loading.findUniqueOrThrow({
        where: { id: loadingId },
        include: { supplier: true },
      });
      const crop = await tx.crop.findUniqueOrThrow({
        where: { id: cropId },
        include: listInclude.crop.include,
      });
      if ("supplierId" in input && input.supplierId !== loading.supplierId)
        throw new Invalid(
          "Точка погрузки не относится к выбранному поставщику",
          "loadingId",
        );
      const replace = kind === "create" || kind === "receive";
      if (
        replace &&
        (loading.archived || loading.supplier.archived || crop.archived)
      )
        throw new Invalid("Архивная запись недоступна для пополнения");
      if (
        !old &&
        (await tx.stock.findUnique({
          where: { loadingId_cropId: { loadingId, cropId } },
        }))
      )
        throw new ConflictException(
          "Позиция уже существует. Откройте её и выберите «Пополнить остаток»",
        );
      if (
        replace &&
        (await tx.stock.findFirst({
          where: { loadingId, cropId: { not: cropId }, total: { gt: 0 } },
        }))
      )
        throw new ConflictException("На точке уже хранится другая культура");
      const total = volume(input, old);
      const facts: Record<string, string> = replace
        ? {}
        : { ...(old?.facts as Record<string, string>) };
      if ("facts" in input && input.facts) {
        if (input.cropVersion !== undefined)
          matchVersion(crop, input.cropVersion);
        for (const [key, value] of Object.entries(input.facts)) {
          const metric = crop.metrics.find((m) => String(m.id) === key);
          if (!metric) throw new Invalid("Показатель не относится к культуре");
          if (value === "") delete facts[key];
          else facts[key] = actual(value, metric);
        }
      }
      const { price, priceDate, priceChanged } = await resolvePrice(
        actor.id,
        tx,
        input,
        old,
        loading.supplierId,
        cropId,
      );
      const data = {
        total,
        price,
        priceDate,
        facts,
        confirmedAt: kind === "edit" ? old!.confirmedAt : new Date(),
      };
      const row = old
        ? await tx.stock.update({
            where: { id: old.id },
            data: { ...data, version: { increment: 1 } },
          })
        : await tx.stock.create({ data: { ...data, cropId, loadingId } });
      const stockId = row.id;
      if (replace) await tx.photo.deleteMany({ where: { stockId } });
      if (photos.length)
        await tx.photo.createMany({
          data: photos.map((photo) => ({ ...photo, stockId })),
        });
      await tx.movement.create({
        data: {
          stockId,
          actorId: actor.id,
          kind,
          reason: "reason" in input ? input.reason : "",
          before: old?.total ?? 0,
          after: total,
          reservedBefore: old?.reserved ?? 0,
          reservedAfter: row.reserved,
          oldPrice: old?.price,
          price,
          priceDate,
          priceChanged,
          snapshot: json({
            facts,
            metrics: crop.metrics,
            crop: crop.name,
            loading: loading.name,
            supplier: loading.supplier.name,
            addedPhotos: photos.length,
            author: actor.name,
          }),
        },
      });
      return present(row);
    });
  }
}
function unpack(body: unknown) {
  if (
    body &&
    typeof body === "object" &&
    "payload" in body &&
    typeof body.payload === "string"
  ) {
    try {
      return JSON.parse(body.payload);
    } catch {
      throw new Invalid("Проверьте данные формы");
    }
  }
  return body;
}
const upload = FilesInterceptor("photos", 10, {
  limits: { fileSize: 10485760, fields: 1, fieldSize: 1048576 },
});
@Controller("stocks")
class InventoryController {
  constructor(private service: InventoryService) {}
  @Get()
  @ApiQuery({ name: "from", required: false })
  @ApiQuery({ name: "to", required: false })
  @ApiQuery({ name: "stale", required: false })
  list(@Query() q: unknown, @Actor() user: Principal) {
    return this.service.list(q, user);
  }
  @Get(":id") get(@Param("id", ParseIntPipe) key: number) {
    return this.service.detail(id.parse(key));
  }
  @Get("photos/:id") async photo(
    @Param("id", ParseIntPipe) key: number,
    @Res() res: Response,
  ) {
    const photo = await this.service.photo(id.parse(key));
    res
      .type(photo.mime)
      .set("Cache-Control", "private, no-store")
      .send(Buffer.from(photo.bytes));
  }
  @Writers()
  @Post()
  @UseInterceptors(upload)
  @ApiConsumes("application/json", "multipart/form-data")
  @BodySpec(initial)
  add(
    @Actor() user: Principal,
    @Body() body: unknown,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    return this.service.write(user, initial.parse(unpack(body)), files);
  }
  @Writers()
  @Post(":id")
  @UseInterceptors(upload)
  @ApiConsumes("application/json", "multipart/form-data")
  @BodySpec(change)
  update(
    @Actor() user: Principal,
    @Param("id", ParseIntPipe) key: number,
    @Body() body: unknown,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    return this.service.write(
      user,
      change.parse(unpack(body)),
      files,
      id.parse(key),
    );
  }
}
@Module({ controllers: [InventoryController], providers: [InventoryService] })
export class InventoryModule {}

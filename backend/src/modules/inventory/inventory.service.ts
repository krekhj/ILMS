import { ReconciliationService } from "./services/reconciliation.service";
import { ReplenishmentService } from "./services/replenishment.service";
import { QualityMetricsService } from "../quality-metrics/quality-metrics.service";
import { ForbiddenException, Injectable } from "@nestjs/common";
import { Principal } from "../../common/auth/principal";
import { Invalid } from "../../common/errors/invalid";
import { matchVersion } from "../../common/validation/version";
import { PrismaService, json } from "../../database/prisma.service";
import { PhotosService } from "../photos/photos.service";
import { PurchasePricesService } from "../purchase-prices/purchase-prices.service";

import { volume } from "./domain/volume";
import { Input } from "./dto/stock-command";
import { StockQuery } from "./dto/stock-query";
import { present } from "./inventory.presenter";
import { InventoryRepository } from "./inventory.repository";
@Injectable()
export class InventoryService {
  constructor(
    private db: PrismaService,
    private reconciliation: ReconciliationService,
    private quality: QualityMetricsService,
    private replenishment: ReplenishmentService,
    private repository: InventoryRepository,
    private photos: PhotosService,
    private prices: PurchasePricesService,
  ) {}
  async list(query: StockQuery, user: Principal) {
    const { from, to, stale } = query;
    if (stale === "true" && user.role === "SALES")
      throw new ForbiddenException("Недостаточно прав для этого действия");
    if (from && to && from > to)
      throw new Invalid(
        "Дата начала периода не может быть позже даты окончания",
        "from",
      );

    const rows = await this.repository.list(query, user.role !== "SALES");
    return rows.filter((r) => stale !== "true" || r.stale);
  }
  detail(key: number) {
    return this.repository.detail(key);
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
    const photos = await this.photos.decode(files);
    return this.db.write(actor, async (tx) => {
      const old = key
        ? await tx.stock.findUniqueOrThrow({ where: { id: key } })
        : null;
      if (old && "version" in input) matchVersion(old, input.version);
      const { loadingId, cropId, loading, crop, replace } =
        await this.replenishment.loadPosition(tx, input, old);
      const total =
        "action" in input &&
        (input.action === "adjust" || input.action === "confirm")
          ? this.reconciliation.reconcile(old!, input)
          : "total" in input
            ? volume(input, old)
            : old!.total;
      const facts = this.quality.updateFacts(
        input,
        crop,
        replace ? {} : old!.facts,
      );
      const { price, priceDate, priceChanged } = await this.prices.resolve(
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
      await this.photos.save(tx, stockId, replace, photos);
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

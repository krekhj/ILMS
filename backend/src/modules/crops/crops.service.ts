import { checkMetrics } from "../quality-metrics/domain/validate-metrics";
import { Injectable } from "@nestjs/common";
import { Tx } from "../../database/prisma.service";
import { CropEntry } from "./dto/entry";
import { catalogValues } from "../../common/validation/catalog-entry";
import { QualityMetricsService } from "../quality-metrics/quality-metrics.service";
import { activeMetrics } from "./active-metrics";
@Injectable()
export class CropsService {
  constructor(private metrics: QualityMetricsService) {}
  async save(tx: Tx, entry: CropEntry, key?: number) {
    const where = { id: key };
    const common = catalogValues(entry, key);
    checkMetrics(entry.metrics);
    const crop = key
      ? await tx.crop.update({ where, data: common })
      : await tx.crop.create({ data: common });
    const cropId = crop.id;
    await this.metrics.sync(tx, cropId, entry.metrics);
    return tx.crop.findUniqueOrThrow({
      where: { id: cropId },
      include: activeMetrics,
    });
  }
}

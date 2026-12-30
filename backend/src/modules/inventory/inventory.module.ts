import { ReconciliationService } from "./services/reconciliation.service";
import { ReplenishmentService } from "./services/replenishment.service";
import { QualityMetricsModule } from "../quality-metrics/quality-metrics.module";
import { Module } from "@nestjs/common";
import { PhotosModule } from "../photos/photos.module";
import { PurchasePricesModule } from "../purchase-prices/purchase-prices.module";
import { InventoryController } from "./inventory.controller";
import { InventoryRepository } from "./inventory.repository";
import { InventoryService } from "./inventory.service";
@Module({
  imports: [QualityMetricsModule, PhotosModule, PurchasePricesModule],
  controllers: [InventoryController],
  providers: [
    ReconciliationService,
    ReplenishmentService,
    InventoryRepository,
    InventoryService,
  ],
})
export class InventoryModule {}

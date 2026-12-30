import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { CropsModule } from "../crops/crops.module";
import { DeliveryPointsModule } from "../delivery-points/delivery-points.module";
import { LoadingPointsModule } from "../loading-points/loading-points.module";
import { SuppliersModule } from "../suppliers/suppliers.module";
import { CatalogController } from "./catalog.controller";
import { CatalogService } from "./catalog.service";
@Module({
  imports: [
    AuditModule,
    SuppliersModule,
    LoadingPointsModule,
    DeliveryPointsModule,
    CropsModule,
  ],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}

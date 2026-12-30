import { Module } from "@nestjs/common";
import { QualityMetricsModule } from "../quality-metrics/quality-metrics.module";
import { CropsService } from "./crops.service";
@Module({
  providers: [CropsService],
  exports: [CropsService],
  imports: [QualityMetricsModule],
})
export class CropsModule {}

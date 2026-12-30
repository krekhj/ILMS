import { Module } from "@nestjs/common";
import { QualityMetricsService } from "./quality-metrics.service";
@Module({
  providers: [QualityMetricsService],
  exports: [QualityMetricsService],
})
export class QualityMetricsModule {}

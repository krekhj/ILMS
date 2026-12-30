import { Module } from "@nestjs/common";
import { DeliveryPointsService } from "./delivery-points.service";
@Module({
  providers: [DeliveryPointsService],
  exports: [DeliveryPointsService],
})
export class DeliveryPointsModule {}

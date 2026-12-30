import { Module } from "@nestjs/common";
import { PurchasePricesService } from "./purchase-prices.service";
@Module({
  providers: [PurchasePricesService],
  exports: [PurchasePricesService],
})
export class PurchasePricesModule {}

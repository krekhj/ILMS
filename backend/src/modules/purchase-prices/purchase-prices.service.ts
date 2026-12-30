import { ConflictException, Injectable } from "@nestjs/common";
import { Prisma, Stock } from "@prisma/client";
import { createHmac, randomBytes } from "node:crypto";

import { Tx } from "../../database/prisma.service";
import {
  priceAlert,
  PriceInput,
  resolvePurchasePrice,
  percentDifference,
} from "./domain/price";
@Injectable()
export class PurchasePricesService {
  private readonly confirmationKey = randomBytes(32);
  async resolve(
    actorId: number,
    tx: Tx,
    input: PriceInput,
    previous: Stock | null,
    supplierId: number,
    cropId: number,
  ) {
    const result = resolvePurchasePrice(
      input,
      previous && {
        price: previous.price.toFixed(),
        priceDate: previous.priceDate,
      },
      new Date(),
    );
    const price = new Prisma.Decimal(result.price);
    if (result.amountChanged) {
      const last = await tx.movement.findFirst({
        where: {
          priceChanged: true,
          stock: { cropId, loading: { supplierId } },
        },
        orderBy: { id: "desc" },
      });
      if (last && priceAlert(last.price.toFixed(), price.toFixed())) {
        const token = createHmac("sha256", this.confirmationKey)
          .update([actorId, last.id, price.toFixed(2)].join("/"))
          .digest("hex");
        if (input.confirmPrice !== token)
          throw new ConflictException({
            code: "PRICE",
            token,
            message:
              "Цена отличается от предыдущей (" +
              last.price.toFixed(2) +
              " ₽) на " +
              percentDifference(last.price.toFixed(), result.price) +
              " %. Проверьте, нет ли опечатки.",
          });
      }
    }
    return {
      price,
      priceDate: result.priceDate,
      priceChanged: result.priceChanged,
    };
  }
}

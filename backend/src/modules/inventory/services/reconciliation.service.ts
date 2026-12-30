import { Injectable } from "@nestjs/common";
import { Prisma, Stock } from "@prisma/client";
import { adjust } from "../domain/quantity";
import { Input } from "../dto/stock-command";

@Injectable()
export class ReconciliationService {
  reconcile(
    previous: Stock,
    input: Extract<Input, { action: "adjust" | "confirm" }>,
  ) {
    if (input.action === "confirm") return previous.total;
    return new Prisma.Decimal(
      adjust(
        previous.total.toFixed(),
        previous.reserved.toFixed(),
        input.total,
        input.reason,
      ).toFixed(),
    );
  }
}

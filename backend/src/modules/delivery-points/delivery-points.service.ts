import { Injectable } from "@nestjs/common";
import { Tx } from "../../database/prisma.service";
import { DeliveryPointEntry } from "./dto/entry";
import { catalogValues } from "../../common/validation/catalog-entry";
@Injectable()
export class DeliveryPointsService {
  async save(tx: Tx, entry: DeliveryPointEntry, key?: number) {
    const where = { id: key };
    const common = catalogValues(entry, key);
    const data = { ...common, kind: entry.kind, country: entry.country };
    return key
      ? tx.delivery.update({ where, data })
      : tx.delivery.create({ data });
  }
}

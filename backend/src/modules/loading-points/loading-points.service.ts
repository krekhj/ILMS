import { Injectable } from "@nestjs/common";
import { Invalid } from "../../common/errors/invalid";
import { Tx } from "../../database/prisma.service";
import { LoadingPointEntry } from "./dto/entry";
import { catalogValues } from "../../common/validation/catalog-entry";
@Injectable()
export class LoadingPointsService {
  async save(tx: Tx, entry: LoadingPointEntry, key?: number) {
    const where = { id: key };
    const common = catalogValues(entry, key);
    const { region, address, supplierId } = entry;
    const old = key ? await tx.loading.findUnique({ where }) : null;
    if (old?.supplierId !== supplierId) {
      if (old && (await tx.stock.count({ where: { loadingId: key } })))
        throw new Invalid(
          "У точки есть остатки. Изменить поставщика нельзя",
          "supplierId",
        );
      if (
        !(await tx.supplier.findFirst({
          where: { id: supplierId, archived: false },
        }))
      )
        throw new Invalid("Выберите действующего поставщика", "supplierId");
    }
    const data = { ...common, region, address, supplierId };
    return key
      ? tx.loading.update({ where, data })
      : tx.loading.create({ data });
  }
}

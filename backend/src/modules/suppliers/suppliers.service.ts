import { Injectable } from "@nestjs/common";
import { Invalid } from "../../common/errors/invalid";
import { Tx } from "../../database/prisma.service";
import { SupplierEntry } from "./dto/entry";
import { catalogValues } from "../../common/validation/catalog-entry";
@Injectable()
export class SuppliersService {
  async save(tx: Tx, entry: SupplierEntry, key?: number) {
    const where = { id: key };
    const common = catalogValues(entry, key);
    const { inn, contact, phone, email, region } = entry;
    const found = await tx.supplier.findUnique({ where: { inn } });
    if (found && found.id !== key)
      throw new Invalid(
        "Поставщик с таким ИНН уже есть — " + found.name,
        "inn",
      );
    const data = { ...common, inn, contact, phone, email, region };
    return key
      ? tx.supplier.update({ where, data })
      : tx.supplier.create({ data });
  }
}

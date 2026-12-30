import { Tx } from "../../database/prisma.service";
import { activeMetrics } from "../crops/active-metrics";
import { Entry } from "./dto/entry";

export function catalogRecord(tx: Tx, type: Entry["type"], id: number) {
  const where = { id };
  switch (type) {
    case "suppliers":
      return {
        read: () => tx.supplier.findUniqueOrThrow({ where }),
        references: () => tx.loading.count({ where: { supplierId: id } }),
        remove: () => tx.supplier.delete({ where }),
      };
    case "loading":
      return {
        read: () => tx.loading.findUniqueOrThrow({ where }),
        references: () => tx.stock.count({ where: { loadingId: id } }),
        remove: () => tx.loading.delete({ where }),
      };
    case "delivery":
      return {
        read: () => tx.delivery.findUniqueOrThrow({ where }),
        references: () => 0,
        remove: () => tx.delivery.delete({ where }),
      };
    case "crops":
      return {
        read: () =>
          tx.crop.findUniqueOrThrow({ where, include: activeMetrics }),
        references: () => tx.stock.count({ where: { cropId: id } }),
        remove: () => tx.crop.delete({ where }),
      };
  }
  (type) satisfies never;
  throw new Error("Неизвестный тип справочника");
}

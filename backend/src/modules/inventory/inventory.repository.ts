import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../database/prisma.service";
import { StockQuery } from "./dto/stock-query";
import { listInclude, present } from "./inventory.presenter";
@Injectable()
export class InventoryRepository {
  constructor(private db: PrismaService) {}
  async list({ from, to }: StockQuery, showPhone: boolean) {
    const rows = await this.db.stock.findMany({
      where: {
        priceDate: {
          gte: from ? new Date(from) : undefined,
          lte: to ? new Date(to) : undefined,
        },
      },
      include: {
        ...listInclude,
        loading: {
          include: {
            supplier: {
              select: {
                id: true,
                name: true,
                region: true,
                archived: true,
                phone: showPhone,
              },
            },
          },
        },
      },
      orderBy: { id: "desc" },
    });
    return rows.map(present);
  }
  async detail(key: number) {
    const row = await this.db.stock.findUniqueOrThrow({
      where: { id: key },
      include: {
        ...listInclude,
        movements: {
          include: { actor: { select: { name: true } } },
          orderBy: { id: "desc" },
        },
      },
    });
    return present(row);
  }
}

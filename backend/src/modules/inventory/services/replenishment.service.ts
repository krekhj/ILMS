import { Injectable, ConflictException } from "@nestjs/common";
import { Stock } from "@prisma/client";
import { Tx } from "../../../database/prisma.service";
import { Invalid } from "../../../common/errors/invalid";
import { Input } from "../dto/stock-command";
import { activeMetrics } from "../../crops/active-metrics";
@Injectable()
export class ReplenishmentService {
  async loadPosition(tx: Tx, input: Input, old: Stock | null) {
    const { loadingId, cropId } = "loadingId" in input ? input : old!;
    const loading = await tx.loading.findUniqueOrThrow({
      where: { id: loadingId },
      include: { supplier: true },
    });
    const crop = await tx.crop.findUniqueOrThrow({
      where: { id: cropId },
      include: activeMetrics,
    });
    if ("supplierId" in input && input.supplierId !== loading.supplierId)
      throw new Invalid(
        "Точка погрузки не относится к выбранному поставщику",
        "loadingId",
      );
    const replace = !("action" in input) || input.action === "receive";
    if (
      replace &&
      (loading.archived || loading.supplier.archived || crop.archived)
    )
      throw new Invalid("Архивная запись недоступна для пополнения");
    if (
      !old &&
      (await tx.stock.findUnique({
        where: { loadingId_cropId: { loadingId, cropId } },
      }))
    )
      throw new ConflictException(
        "Позиция уже существует. Откройте её и выберите «Пополнить остаток»",
      );
    if (
      replace &&
      (await tx.stock.findFirst({
        where: { loadingId, cropId: { not: cropId }, total: { gt: 0 } },
      }))
    )
      throw new ConflictException("На точке уже хранится другая культура");
    return { loadingId, cropId, loading, crop, replace };
  }
}

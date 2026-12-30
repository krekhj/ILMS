import { activeMetrics } from "../crops/active-metrics";
import { Prisma, Stock } from "@prisma/client";
import { isStale } from "./domain/freshness";
export const listInclude = {
  loading: {
    include: {
      supplier: {
        select: { id: true, name: true, region: true, archived: true },
      },
    },
  },
  crop: {
    include: activeMetrics,
  },
  photos: { select: { id: true } },
} satisfies Prisma.StockInclude;
export function present<T extends Stock>(row: T) {
  return {
    ...row,
    available: row.total.minus(row.reserved),
    stale: isStale(row.confirmedAt),
  };
}

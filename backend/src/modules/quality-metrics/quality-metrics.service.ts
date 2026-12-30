import { Metric, Prisma } from "@prisma/client";
import { matchVersion } from "../../common/validation/version";
import { Invalid } from "../../common/errors/invalid";
import { actual } from "./domain/actual";
import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { Tx } from "../../database/prisma.service";
import { metric } from "./dto/metric";
@Injectable()
export class QualityMetricsService {
  updateFacts(
    input:
      | { facts?: Record<string, string>; cropVersion?: number }
      | { action: string },
    crop: { version: number; metrics: Metric[] },
    previous: Prisma.JsonValue,
  ) {
    const facts = { ...(previous as Record<string, string>) };
    if ("facts" in input && input.facts) {
      if (input.cropVersion !== undefined)
        matchVersion(crop, input.cropVersion);
      for (const [key, value] of Object.entries(input.facts)) {
        const metric = crop.metrics.find((m) => String(m.id) === key);
        if (!metric) throw new Invalid("Показатель не относится к культуре");
        if (value === "") delete facts[key];
        else facts[key] = actual(value, metric);
      }
    }
    return facts;
  }
  async sync(tx: Tx, cropId: number, metrics: z.infer<typeof metric>[]) {
    await tx.metric.updateMany({
      where: {
        cropId,
        id: { notIn: metrics.flatMap((m) => (m.id ? [m.id] : [])) },
      },
      data: { retired: true },
    });
    for (const { id: metricId, ...m } of metrics) {
      if (metricId) {
        const previous = await tx.metric.findUniqueOrThrow({
          where: { id: metricId, cropId, retired: false },
        });
        if (previous.unit === m.unit) {
          await tx.metric.update({ where: { id: metricId }, data: m });
          continue;
        }
        await tx.metric.update({
          where: { id: metricId },
          data: { retired: true },
        });
      }
      await tx.metric.create({ data: { ...m, cropId } });
    }
  }
}

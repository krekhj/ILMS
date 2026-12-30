import { ConflictException, Injectable } from "@nestjs/common";
import { Principal } from "../../common/auth/principal";
import { matchVersion } from "../../common/validation/version";
import { PrismaService, Tx } from "../../database/prisma.service";
import { AuditService } from "../audit/audit.service";
import { activeMetrics } from "../crops/active-metrics";
import { CropsService } from "../crops/crops.service";
import { DeliveryPointsService } from "../delivery-points/delivery-points.service";
import { LoadingPointsService } from "../loading-points/loading-points.service";
import { SuppliersService } from "../suppliers/suppliers.service";
import { catalogRecord } from "./catalog.repository";
import { Entry } from "./dto/entry";
@Injectable()
export class CatalogService {
  constructor(
    private db: PrismaService,
    private audit: AuditService,
    private suppliers: SuppliersService,
    private loadingPoints: LoadingPointsService,
    private deliveryPoints: DeliveryPointsService,
    private crops: CropsService,
  ) {}
  async list() {
    const orderBy = { name: "asc" as const };
    const [suppliers, loading, delivery, crops] = await this.db.$transaction([
      this.db.supplier.findMany({ orderBy }),
      this.db.loading.findMany({ orderBy }),
      this.db.delivery.findMany({ orderBy }),
      this.db.crop.findMany({ orderBy, include: activeMetrics }),
    ]);
    return { suppliers, loading, delivery, crops };
  }
  save(user: Principal, entry: Entry, key?: number) {
    return this.db.write(user, async (tx) => {
      const old = key ? await catalogRecord(tx, entry.type, key).read() : null;
      if (old) matchVersion(old, entry.version);
      const row = await this.saveEntry(tx, entry, key);
      await this.audit.record(
        tx,
        user.id,
        entry.type + (key ? ".edit" : ".create"),
        {
          old,
          row,
        },
      );
      return row;
    });
  }
  remove(user: Principal, type: Entry["type"], id: number, version: number) {
    return this.db.write(user, async (tx) => {
      const record = catalogRecord(tx, type, id);
      const old = await record.read();
      matchVersion(old, version);
      if (await record.references())
        throw new ConflictException({
          code: "USED",
          message: "Запись уже используется. Переведите её в архив",
        });
      await record.remove();
      await this.audit.record(tx, user.id, type + ".delete", old);
      return { ok: true };
    });
  }

  private saveEntry(tx: Tx, entry: Entry, key?: number) {
    switch (entry.type) {
      case "suppliers":
        return this.suppliers.save(tx, entry, key);
      case "loading":
        return this.loadingPoints.save(tx, entry, key);
      case "delivery":
        return this.deliveryPoints.save(tx, entry, key);
      case "crops":
        return this.crops.save(tx, entry, key);
    }
  }
}

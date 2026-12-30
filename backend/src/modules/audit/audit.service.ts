import { Injectable } from "@nestjs/common";
import { Tx, json } from "../../database/prisma.service";
@Injectable()
export class AuditService {
  async record(tx: Tx, actorId: number, action: string, data: unknown) {
    await tx.audit.create({ data: { actorId, action, data: json(data) } });
  }
}

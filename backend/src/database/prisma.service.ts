import {
  Injectable,
  OnModuleDestroy,
  UnauthorizedException,
} from "@nestjs/common";
import { Prisma, PrismaClient } from "@prisma/client";
import { idle, Principal } from "../common/auth/principal";
export type Tx = Prisma.TransactionClient;
export function json(data: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(data));
}
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy() {
    await this.$disconnect();
  }
  write<T>(actor: Principal, fn: (tx: Tx) => Promise<T>) {
    return this.$transaction(
      async (tx) => {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(804310)`;
        // The account could have changed while a file was being decoded or a write was queued.
        const active = await tx.session.findFirst({
          where: {
            id: actor.sid,
            userId: actor.id,
            user: { enabled: true, role: actor.role },
            lastSeen: { gt: new Date(Date.now() - idle) },
          },
          select: { id: true },
        });
        if (!active)
          throw new UnauthorizedException("Сеанс завершён. Войдите снова");
        return fn(tx);
      },
      { timeout: 15000 },
    );
  }
}

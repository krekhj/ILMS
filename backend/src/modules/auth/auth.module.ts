import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { AuditModule } from "../audit/audit.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { SessionGuard } from "./session.guard";
@Module({
  imports: [
    AuditModule,
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret || secret.length < 32)
          throw new Error("JWT_SECRET должен содержать минимум 32 символа");
        return { secret };
      },
    }),
  ],
  providers: [AuthService, { provide: APP_GUARD, useClass: SessionGuard }],
  controllers: [AuthController],
})
export class AuthModule {}

import { Module } from "@nestjs/common";
import { LoadingPointsService } from "./loading-points.service";
@Module({ providers: [LoadingPointsService], exports: [LoadingPointsService] })
export class LoadingPointsModule {}

import { Module } from "@nestjs/common";
import { HealthController } from "./health.controller.js";
import { DATABASE_HEALTH_PROBE, HealthService } from "./health.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Module({
  controllers: [HealthController],
  providers: [
    HealthService,
    {
      provide: DATABASE_HEALTH_PROBE,
      useFactory: (prisma: PrismaService) => async () => {
        await prisma.$queryRaw`SELECT 1`;
      },
      inject: [PrismaService],
    },
  ],
})
export class HealthModule {}


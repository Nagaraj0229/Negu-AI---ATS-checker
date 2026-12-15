import { Inject, Injectable } from "@nestjs/common";
import type { HealthResponse } from "@negu/contracts";

export const DATABASE_HEALTH_PROBE = Symbol("DATABASE_HEALTH_PROBE");

@Injectable()
export class HealthService {
  constructor(
    @Inject(DATABASE_HEALTH_PROBE)
    private readonly databaseProbe: () => Promise<void>,
  ) {}

  async readiness(): Promise<HealthResponse> {
    try {
      await this.databaseProbe();
      return {
        service: "api",
        status: "ok",
        timestamp: new Date().toISOString(),
        checks: { database: "ok" },
      };
    } catch {
      return {
        service: "api",
        status: "degraded",
        timestamp: new Date().toISOString(),
        checks: { database: "error" },
      };
    }
  }
}


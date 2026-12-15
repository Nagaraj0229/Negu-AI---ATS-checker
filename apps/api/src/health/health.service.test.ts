import assert from "node:assert/strict";
import test from "node:test";
import { HealthService } from "./health.service.js";

test("reports database readiness when the Prisma probe succeeds", async () => {
  const service = new HealthService(async () => undefined);

  const response = await service.readiness();

  assert.equal(response.service, "api");
  assert.equal(response.status, "ok");
  assert.deepEqual(response.checks, { database: "ok" });
});

test("reports degraded readiness when the database probe fails", async () => {
  const service = new HealthService(async () => {
    throw new Error("database unavailable");
  });

  const response = await service.readiness();

  assert.equal(response.status, "degraded");
  assert.deepEqual(response.checks, { database: "error" });
});


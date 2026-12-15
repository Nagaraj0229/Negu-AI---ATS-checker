import assert from "node:assert/strict";
import test from "node:test";
import { HealthResponseSchema } from "./index";

test("accepts a healthy API response", () => {
  const response = {
    service: "api",
    status: "ok",
    timestamp: new Date().toISOString(),
    checks: { database: "ok" },
  };

  assert.deepEqual(HealthResponseSchema.parse(response), response);
});

test("rejects an invalid health status", () => {
  const response = {
    service: "api",
    status: "ready-ish",
    timestamp: new Date().toISOString(),
  };

  assert.equal(HealthResponseSchema.safeParse(response).success, false);
});


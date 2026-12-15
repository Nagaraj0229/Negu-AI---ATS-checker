import { z } from "zod";

export const HealthStatusSchema = z.enum(["ok", "degraded"]);

export const HealthResponseSchema = z.object({
  service: z.enum(["web", "api"]),
  status: HealthStatusSchema,
  timestamp: z.string().datetime(),
  checks: z.record(z.string(), z.enum(["ok", "error"])).optional(),
});

export type HealthStatus = z.infer<typeof HealthStatusSchema>;
export type HealthResponse = z.infer<typeof HealthResponseSchema>;


export * from "./candidate";

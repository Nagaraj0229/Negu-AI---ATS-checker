import { HealthResponseSchema } from "@negu/contracts";

export function GET(): Response {
  const response = HealthResponseSchema.parse({
    service: "web",
    status: "ok",
    timestamp: new Date().toISOString(),
  });

  return Response.json(response);
}


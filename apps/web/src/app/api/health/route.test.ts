import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "./route.js";

test("frontend health endpoint returns a valid web health response", async () => {
  const response = GET();
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.service, "web");
  assert.equal(body.status, "ok");
  assert.equal(typeof body.timestamp, "string");
});


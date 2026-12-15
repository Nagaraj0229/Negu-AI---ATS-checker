import assert from "node:assert/strict";
import { createHmac, randomBytes } from "node:crypto";
import { test } from "node:test";
import { ForbiddenException } from "@nestjs/common";
import { CsrfGuard } from "./csrf.guard.js";
import { AuthController } from "./auth.controller.js";
import { CSRF_COOKIE } from "./auth.constants.js";

function context(request: { get(name: string): string | undefined; cookies?: Record<string, unknown> }) {
  return { switchToHttp: () => ({ getRequest: () => request }) } as never;
}

test("CSRF guard accepts a signed cookie echoed in the request header from the configured origin", () => {
  const previousSecret = process.env.CSRF_SECRET;
  const previousOrigin = process.env.WEB_ORIGIN;
  process.env.CSRF_SECRET = "test-csrf-secret-that-is-long-enough";
  process.env.WEB_ORIGIN = "http://localhost:3000";
  const nonce = randomBytes(12).toString("base64url");
  const signature = createHmac("sha256", process.env.CSRF_SECRET).update(nonce).digest("base64url");
  const token = `${nonce}.${signature}`;
  const guard = new CsrfGuard();
  assert.equal(guard.canActivate(context({ get: (name) => ({ origin: "http://localhost:3000", "x-csrf-token": token }[name]), cookies: { [CSRF_COOKIE]: token } })), true);
  if (previousSecret === undefined) delete process.env.CSRF_SECRET; else process.env.CSRF_SECRET = previousSecret;
  if (previousOrigin === undefined) delete process.env.WEB_ORIGIN; else process.env.WEB_ORIGIN = previousOrigin;
});

test("CSRF guard rejects a mismatched token and an unapproved origin", () => {
  process.env.CSRF_SECRET = "test-csrf-secret-that-is-long-enough";
  process.env.WEB_ORIGIN = "http://localhost:3000";
  const guard = new CsrfGuard();
  assert.throws(() => guard.canActivate(context({ get: (name) => ({ origin: "http://localhost:3000", "x-csrf-token": "wrong" }[name]), cookies: { [CSRF_COOKIE]: "wrong" } })), ForbiddenException);
  assert.throws(() => guard.canActivate(context({ get: (name) => ({ origin: "https://attacker.invalid", "x-csrf-token": "wrong" }[name]), cookies: { [CSRF_COOKIE]: "wrong" } })), ForbiddenException);
});

test("CSRF issuance preserves a valid cookie across tabs and replaces tampered cookies", () => {
  const previous = process.env.CSRF_SECRET;
  process.env.CSRF_SECRET = "test-csrf-secret-that-is-long-enough";
  try {
    const controller = new AuthController({} as never);
    const response = { cookie: () => undefined, clearCookie: () => undefined };
    const first = controller.csrf({ cookies: {} }, response);
    const reused = controller.csrf({ cookies: { [CSRF_COOKIE]: first.csrfToken } }, response);
    const replaced = controller.csrf({ cookies: { [CSRF_COOKIE]: "tampered" } }, response);
    assert.equal(reused.csrfToken, first.csrfToken);
    assert.notEqual(replaced.csrfToken, "tampered");
  } finally {
    if (previous === undefined) delete process.env.CSRF_SECRET;
    else process.env.CSRF_SECRET = previous;
  }
});
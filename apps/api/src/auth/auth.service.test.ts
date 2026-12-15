import assert from "node:assert/strict";
import { test } from "node:test";
import { hash } from "@node-rs/argon2";
import { ConflictException, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "./auth.guard.js";
import { AuthController } from "./auth.controller.js";
import { LoginDto, RegisterDto } from "./auth.dto.js";
import { validate } from "class-validator";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "./auth.constants.js";
import { AuthService } from "./auth.service.js";
import type { PrismaService } from "../prisma/prisma.service.js";

test("registration lowercases email and hashes password before persistence", async () => {
  let created: Record<string, unknown> | undefined;
  const prisma = { user: { create: async (args: { data: Record<string, unknown> }) => { created = args.data; return args.data; } } };
  const service = new AuthService(prisma as unknown as PrismaService, {} as never);
  await service.register(" Ada Lovelace ", "ADA@EXAMPLE.COM ", "long test passphrase");
  assert.equal(created?.name, "Ada Lovelace");
  assert.equal(created?.email, "ada@example.com");
  assert.notEqual(created?.passwordHash, "long test passphrase");
  assert.match(String(created?.passwordHash), /^\$argon2id\$/);
});

test("duplicate registrations are handled with the same generic accepted response", async () => {
  const controller = new AuthController({ register: async () => { throw new ConflictException("duplicate"); } } as never);
  assert.deepEqual(await controller.register({ name: "Ada", email: "ada@example.com", password: "long passphrase" }), {
    message: "If the details are eligible, the account is ready. Please sign in.",
  });
});

test("login creates a session with only a refresh token hash and returns public user data", async () => {
  const passwordHash = await hash("long test passphrase");
  const user = { id: "user-1", name: "Ada", email: "ada@example.com", passwordHash, createdAt: new Date() };
  let sessionData: Record<string, unknown> | undefined;
  const prisma = {
    user: { findUnique: async () => user },
    session: { create: async (args: { data: Record<string, unknown> }) => { sessionData = args.data; return args.data; } },
  };
  const jwt = { signAsync: async (payload: unknown) => JSON.stringify(payload) };
  const service = new AuthService(prisma as unknown as PrismaService, jwt as never);
  const result = await service.login("ADA@example.com", "long test passphrase");
  assert.equal(result.user.email, user.email);
  assert.equal(result.user.name, "Ada");
  assert.equal("passwordHash" in result.user, false);
  assert.equal(typeof result.refreshToken, "string");
  assert.notEqual(sessionData?.refreshTokenHash, result.refreshToken);
  assert.equal(String(sessionData?.refreshTokenHash).length, 64);
});

test("login rejects incorrect credentials with a generic response", async () => {
  const passwordHash = await hash("correct passphrase");
  const user = { id: "user-1", name: "Ada", email: "ada@example.com", passwordHash, createdAt: new Date() };
  const prisma = { user: { findUnique: async () => user } };
  const service = new AuthService(prisma as unknown as PrismaService, {} as never);
  await assert.rejects(service.login(user.email, "wrong passphrase"), /Email or password is incorrect/);
  await assert.rejects(service.login("missing@example.com", "wrong passphrase"), /Email or password is incorrect/);
});

test("refresh rotates an active session atomically and rejects reuse", async () => {
  const user = { id: "user-1", name: "Ada", email: "ada@example.com", passwordHash: "unused", createdAt: new Date() };
  const original = { id: "old-id", userId: user.id, refreshTokenHash: "", tokenFamilyId: "family", revokedAt: null, expiresAt: new Date(Date.now() + 60_000), user };
  let revoked = false;
  const prisma = {
    session: {
      findUnique: async () => ({ ...original, revokedAt: revoked ? new Date() : null }),
      updateMany: async () => { revoked = true; return { count: 1 }; },
    },
    $transaction: async (operation: (tx: unknown) => Promise<unknown>) => operation({
      session: {
        updateMany: async () => { if (revoked) return { count: 0 }; revoked = true; return { count: 1 }; },
        create: async () => ({}),
      },
    }),
  };
  const jwt = { signAsync: async () => "access-token" };
  const service = new AuthService(prisma as unknown as PrismaService, jwt as never);
  const token = "refresh-secret";
  original.refreshTokenHash = (await import("node:crypto")).createHash("sha256").update(token).digest("hex");
  const rotated = await service.refresh(token);
  assert.notEqual(rotated.refreshToken, token);
  assert.equal(rotated.accessToken, "access-token");
  await assert.rejects(service.refresh(token), /Session expired/);
});

test("refresh rejects an expired session", async () => {
  const token = "expired-refresh";
  const refreshTokenHash = (await import("node:crypto")).createHash("sha256").update(token).digest("hex");
  const prisma = { session: { findUnique: async () => ({ id: "expired", tokenFamilyId: "family", revokedAt: null, expiresAt: new Date(0), refreshTokenHash }) } };
  const service = new AuthService(prisma as unknown as PrismaService, {} as never);
  await assert.rejects(service.refresh(token), UnauthorizedException);
});

test("logout and logout-all revoke only active user sessions", async () => {
  const calls: unknown[] = [];
  const prisma = { session: { updateMany: async (args: unknown) => { calls.push(args); return { count: 1 }; } } };
  const service = new AuthService(prisma as unknown as PrismaService, {} as never);
  await service.logout("session-1");
  await service.logoutAll("user-1");
  assert.equal(calls.length, 2);
  assert.deepEqual((calls[0] as { where: unknown }).where, { id: "session-1", revokedAt: null });
  assert.ok((calls[0] as { data: { revokedAt: Date } }).data.revokedAt instanceof Date);
  assert.deepEqual((calls[1] as { where: unknown }).where, { userId: "user-1", revokedAt: null });
});

test("protected requests without an access cookie are rejected", async () => {
  const guard = new AuthGuard({ verifyAsync: async () => ({ sub: "user-1", sid: "session-1" }) } as never, { isSessionActive: async () => true } as never);
  const context = { switchToHttp: () => ({ getRequest: () => ({ cookies: {} }) }) } as never;
  await assert.rejects(guard.canActivate(context), UnauthorizedException);
});

test("protected requests reject expired access tokens", async () => {
  const guard = new AuthGuard({ verifyAsync: async () => { throw new Error("expired"); } } as never, {} as never);
  const context = { switchToHttp: () => ({ getRequest: () => ({ cookies: { [ACCESS_COOKIE]: "expired-token" } }) }) } as never;
  await assert.rejects(guard.canActivate(context), UnauthorizedException);
});

test("production authentication cookies are HTTP-only, Secure and SameSite=Lax", async () => {
  const previousMode = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  const user = { id: "user-1", name: "Ada", email: "ada@example.com", createdAt: new Date().toISOString() };
  const controller = new AuthController({ login: async () => ({ accessToken: "access-value", refreshToken: "refresh-value", user }) } as never);
  const cookies: Array<{ name: string; value: string; options: Record<string, unknown> }> = [];
  await controller.login({ email: user.email, password: "test password" }, { cookie: (name, value, options) => cookies.push({ name, value, options }), clearCookie: () => undefined });
  process.env.NODE_ENV = previousMode;
  assert.equal(cookies.length, 2);
  assert.equal(cookies[0].name, ACCESS_COOKIE);
  assert.equal(cookies[1].name, REFRESH_COOKIE);
  for (const cookie of cookies) {
    assert.equal(cookie.options.httpOnly, true);
    assert.equal(cookie.options.secure, true);
    assert.equal(cookie.options.sameSite, "lax");
  }
});

test("request DTOs reject malformed email and too-short passwords", async () => {
  const login = Object.assign(new LoginDto(), { email: "bad", password: "x" });
  const registration = Object.assign(new RegisterDto(), { name: "A", email: "bad", password: "short" });
  assert.ok((await validate(login)).length > 0);
  assert.ok((await validate(registration)).length > 0);
});

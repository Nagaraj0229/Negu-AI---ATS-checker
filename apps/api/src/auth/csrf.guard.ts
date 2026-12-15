import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { createHmac, timingSafeEqual } from "node:crypto";
import { CSRF_COOKIE } from "./auth.constants.js";

type RequestLike = { get(name: string): string | undefined; cookies?: Record<string, unknown> };

export function isValidCsrfToken(token: string, secret: string): boolean {
  const [nonce, signature, extra] = token.split(".");
  if (!nonce || !signature || extra) return false;
  const expected = createHmac("sha256", secret).update(nonce).digest("base64url");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

@Injectable()
export class CsrfGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestLike>();
    const allowed = new Set(
      [process.env.WEB_ORIGIN, process.env.API_ORIGIN]
        .filter((item): item is string => Boolean(item))
        .map((item) => new URL(item).origin),
    );
    const origin = request.get("origin");
    const cookie = request.cookies?.[CSRF_COOKIE] as string | undefined;
    const header = request.get("x-csrf-token");
    const secret = process.env.CSRF_SECRET;
    if (
      (origin && !allowed.has(origin)) ||
      !secret ||
      !cookie ||
      !header ||
      cookie !== header ||
      !isValidCsrfToken(cookie, secret)
    ) {
      throw new ForbiddenException("Invalid request security token.");
    }
    return true;
  }
}

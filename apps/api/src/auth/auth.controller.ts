import {
  Body, Controller, Get, HttpCode, HttpStatus, Post, Req, Res, UnauthorizedException,
  UseGuards,
} from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { createHmac, randomBytes } from "node:crypto";
import { Throttle } from "@nestjs/throttler";
import { AuthGuard } from "./auth.guard.js";
import { AuthService } from "./auth.service.js";
import { ACCESS_COOKIE, ACCESS_TTL_SECONDS, CSRF_COOKIE, REFRESH_COOKIE, REFRESH_TTL_MS } from "./auth.constants.js";
import { CsrfGuard, isValidCsrfToken } from "./csrf.guard.js";
import { LoginDto, RegisterDto } from "./auth.dto.js";

type AuthRequest = { auth: { userId: string; sessionId: string } };
type CookieRequest = { cookies?: Record<string, unknown> };
type CookieResponse = {
  cookie(name: string, value: string, options: Record<string, unknown>): void;
  clearCookie(name: string, options: Record<string, unknown>): void;
};
const secure = () => process.env.NODE_ENV === "production";

@ApiTags("authentication")
@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get("csrf")
  @ApiOperation({ summary: "Issue a CSRF token for subsequent auth requests" })
  csrf(@Req() request: CookieRequest, @Res({ passthrough: true }) response: CookieResponse) {
    const secret = process.env.CSRF_SECRET!;
    const existing = request.cookies?.[CSRF_COOKIE];
    let token: string;
    if (typeof existing === "string" && isValidCsrfToken(existing, secret)) {
      token = existing;
    } else {
      const nonce = randomBytes(24).toString("base64url");
      const signature = createHmac("sha256", secret).update(nonce).digest("base64url");
      token = `${nonce}.${signature}`;
    }
    response.cookie(CSRF_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/api" });
    return { csrfToken: token };
  }

  @Post("register")
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: "Create an account; response does not disclose whether the email exists" })
  async register(@Body() body: RegisterDto) {
    try { await this.auth.register(body.name, body.email, body.password); } catch (error) {
      if ((error as { status?: number }).status !== HttpStatus.CONFLICT) throw error;
    }
    return { message: "If the details are eligible, the account is ready. Please sign in." };
  }

  @Post("login")
  @UseGuards(CsrfGuard)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) response: CookieResponse) {
    const tokens = await this.auth.login(body.email, body.password);
    this.setCookies(response, tokens.accessToken, tokens.refreshToken);
    return { user: tokens.user };
  }

  @Post("refresh")
  @UseGuards(CsrfGuard)
  @HttpCode(HttpStatus.OK)
  async refresh(@Req() request: CookieRequest, @Res({ passthrough: true }) response: CookieResponse) {
    const refreshToken = request.cookies?.[REFRESH_COOKIE] as string | undefined;
    if (!refreshToken) throw new UnauthorizedException("Session expired. Please sign in again.");
    try {
      const tokens = await this.auth.refresh(refreshToken);
      this.setCookies(response, tokens.accessToken, tokens.refreshToken);
      return { user: tokens.user };
    } catch (error) {
      this.clearCookies(response);
      throw error;
    }
  }

  @Get("me")
  @UseGuards(AuthGuard)
  async me(@Req() request: AuthRequest) { return { user: await this.auth.getUser(request.auth.userId) }; }

  @Post("logout")
  @UseGuards(CsrfGuard, AuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Req() request: AuthRequest, @Res({ passthrough: true }) response: CookieResponse) {
    await this.auth.logout(request.auth.sessionId);
    this.clearCookies(response);
  }

  @Post("logout-all")
  @UseGuards(CsrfGuard, AuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  async logoutAll(@Req() request: AuthRequest, @Res({ passthrough: true }) response: CookieResponse) {
    await this.auth.logoutAll(request.auth.userId);
    this.clearCookies(response);
  }

  private setCookies(response: CookieResponse, access: string, refresh: string) {
    response.cookie(ACCESS_COOKIE, access, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/api", maxAge: ACCESS_TTL_SECONDS * 1000 });
    response.cookie(REFRESH_COOKIE, refresh, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/api/auth", maxAge: REFRESH_TTL_MS });
  }

  private clearCookies(response: CookieResponse) {
    response.clearCookie(ACCESS_COOKIE, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/api" });
    response.clearCookie(REFRESH_COOKIE, { httpOnly: true, sameSite: "lax", secure: secure(), path: "/api/auth" });
  }
}

import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { ACCESS_COOKIE } from "./auth.constants.js";
import { AuthService } from "./auth.service.js";

type AuthRequest = { cookies?: Record<string, unknown>; auth?: { userId: string; sessionId: string } };

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const token = request.cookies?.[ACCESS_COOKIE] as string | undefined;
    if (!token) throw new UnauthorizedException("Authentication required.");
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string; sid: string }>(token);
      if (!payload.sub || !payload.sid || !(await this.auth.isSessionActive(payload.sid, payload.sub))) {
        throw new UnauthorizedException("Authentication required.");
      }
      request.auth = { userId: payload.sub, sessionId: payload.sid };
      return true;
    } catch {
      throw new UnauthorizedException("Authentication required.");
    }
  }
}

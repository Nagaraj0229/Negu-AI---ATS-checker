import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Algorithm, hash, verify } from "@node-rs/argon2";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service.js";
import { ACCESS_TTL_SECONDS, REFRESH_TTL_MS } from "./auth.constants.js";

const passwordOptions = { algorithm: Algorithm.Argon2id, memoryCost: 65_536, timeCost: 3, parallelism: 1 };
const dummyHash = hash("negu-ai-invalid-account-placeholder", passwordOptions);
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export type PublicUser = { id: string; name: string; email: string; createdAt: Date };
export type AuthTokens = { accessToken: string; refreshToken: string; user: PublicUser };

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async register(name: string, email: string, password: string): Promise<void> {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await hash(password, passwordOptions);
    try {
      await this.prisma.user.create({ data: { name: name.trim(), email: normalizedEmail, passwordHash } });
    } catch (error) {
      if ((error as { code?: string }).code === "P2002") throw new ConflictException("Unable to create account with those details.");
      throw error;
    }
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    const valid = await verify(user?.passwordHash ?? await dummyHash, password).catch(() => false);
    if (!user || !valid) throw new UnauthorizedException("Email or password is incorrect.");
    const now = new Date();
    const refreshToken = randomBytes(32).toString("base64url");
    const session = await this.prisma.session.create({ data: {
      id: randomUUID(), userId: user.id, refreshTokenHash: sha256(refreshToken),
      tokenFamilyId: randomUUID(), expiresAt: new Date(now.getTime() + REFRESH_TTL_MS),
    } });
    const accessToken = await this.jwt.signAsync({ sub: user.id, sid: session.id }, { expiresIn: ACCESS_TTL_SECONDS });
    return { accessToken, refreshToken, user: this.publicUser(user) };
  }

  async refresh(refreshToken: string): Promise<AuthTokens> {
    const tokenHash = sha256(refreshToken);
    const session = await this.prisma.session.findUnique({ where: { refreshTokenHash: tokenHash }, include: { user: true } });
    if (!session) throw new UnauthorizedException("Session expired. Please sign in again.");
    if (session.revokedAt || session.expiresAt <= new Date()) {
      if (session.revokedAt) await this.prisma.session.updateMany({ where: { tokenFamilyId: session.tokenFamilyId, revokedAt: null }, data: { revokedAt: new Date() } });
      throw new UnauthorizedException("Session expired. Please sign in again.");
    }
    const nextId = randomUUID();
    const nextRefresh = randomBytes(32).toString("base64url");
    const now = new Date();
    const rotated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.session.updateMany({ where: { id: session.id, revokedAt: null, expiresAt: { gt: now } }, data: { revokedAt: now, lastUsedAt: now, replacedById: nextId } });
      if (claimed.count !== 1) return false;
      await tx.session.create({ data: { id: nextId, userId: session.userId, refreshTokenHash: sha256(nextRefresh), tokenFamilyId: session.tokenFamilyId, expiresAt: new Date(now.getTime() + REFRESH_TTL_MS) } });
      return true;
    });
    if (!rotated) {
      await this.prisma.session.updateMany({ where: { tokenFamilyId: session.tokenFamilyId, revokedAt: null }, data: { revokedAt: now } });
      throw new UnauthorizedException("Session expired. Please sign in again.");
    }
    const accessToken = await this.jwt.signAsync({ sub: session.userId, sid: nextId }, { expiresIn: ACCESS_TTL_SECONDS });
    return { accessToken, refreshToken: nextRefresh, user: this.publicUser(session.user) };
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.session.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  async isSessionActive(sessionId: string, userId: string): Promise<boolean> {
    const session = await this.prisma.session.findFirst({ where: { id: sessionId, userId, revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } });
    return Boolean(session);
  }

  async getUser(userId: string): Promise<PublicUser> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException("Authentication required.");
    return this.publicUser(user);
  }

  private publicUser(user: { id: string; name: string; email: string; createdAt: Date }): PublicUser {
    return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
  }
}

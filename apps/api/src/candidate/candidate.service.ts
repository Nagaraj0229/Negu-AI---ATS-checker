import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import type { Prisma } from "../generated/prisma/client.js";
import { ActiveVersionSchema, FactInputSchema, FactUpdateSchema, ProfileUpdateSchema, RestoreInputSchema,
  VersionInputSchema, type FactCategory, type SnapshotFact, type VersionContent } from "@negu/contracts";
import { PrismaService } from "../prisma/prisma.service.js";
import { suggestFacts } from "./extraction.js";
import { compareVersions } from "./comparison.js";

type Tx = Prisma.TransactionClient;
function parse<T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false } }, value: unknown): T {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw new BadRequestException("Invalid request fields.");
  return parsed.data;
}
const detailKeys: Record<FactCategory, string[]> = {
  PERSONAL: ["name"], CONTACT: ["kind"], SUMMARY: [], EXPERIENCE: ["employer","title","start","end","location","description"],
  SKILL: ["level"], EDUCATION: ["institution","qualification","field","start","end"], PROJECT: ["role","url","description"],
  CERTIFICATION: ["issuer","date","url"], ACHIEVEMENT: ["date","description"], LANGUAGE: ["proficiency"],
  LINK: ["label"], SECTION: [],
};
function checkDetails(category: FactCategory, details: Record<string,string>) {
  if (Object.keys(details).some(k => !detailKeys[category].includes(k))) throw new BadRequestException("Invalid category details.");
}
const missing = () => new NotFoundException("Resource not found.");
const json = (v: unknown) => v as Prisma.InputJsonValue;
async function lock(tx: Tx, key: string) {
  await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${key}))`;
}
@Injectable()
export class CandidateService {
  constructor(private readonly db: PrismaService) {}
  private profile(tx: Tx, userId: string) {
    return tx.candidateProfile.upsert({ where: { userId }, create: { userId }, update: {} });
  }
  async getProfile(userId: string) {
    return this.db.$transaction(tx => this.profile(tx, userId));
  }
  async updateProfile(userId: string, body: unknown) {
    const data = parse(ProfileUpdateSchema, body);
    return this.db.candidateProfile.upsert({ where: { userId }, create: { userId, ...data }, update: data });
  }
  async listFacts(userId: string) {
    return this.db.candidateFact.findMany({ where: { profile: { userId } }, include: { sources: true },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }], take: 2000 });
  }
  private async fact(tx: Tx, userId: string, id: string) {
    const fact = await tx.candidateFact.findFirst({ where: { id, profile: { userId } }, include: { sources: true } });
    if (!fact) throw missing();
    return fact;
  }
  async createFact(userId: string, body: unknown) {
    const data = parse(FactInputSchema, body);
    checkDetails(data.category, data.details);
    return this.db.$transaction(async tx => {
      await lock(tx, "profile:" + userId);
      const profile = await this.profile(tx, userId);
      if (await tx.candidateFact.count({ where: { profileId: profile.id } }) >= 2000) throw new ConflictException("Fact limit reached.");
      return tx.candidateFact.create({ data: { profileId: profile.id, category: data.category, value: data.value,
        details: json(data.details), sources: { create: { type: "USER_PROVIDED", quote: data.value } } }, include: { sources: true } });
    });
  }
  async updateFact(userId: string, id: string, body: unknown) {
    const data = parse(FactUpdateSchema, body);
    return this.db.$transaction(async tx => {
      await lock(tx, "profile:" + userId);
      const fact = await this.fact(tx, userId, id);
      checkDetails(data.category ?? fact.category, data.details ?? (data.category ? {} : fact.details as Record<string,string>));
      if (!Object.keys(data).length) throw new BadRequestException("No changes supplied.");
      return tx.candidateFact.update({ where: { id }, data: { ...data,
        details: json(data.details ?? (data.category && data.category !== fact.category ? {} : fact.details)),
        status: "USER_CORRECTED", sources: { create: { type: "USER_CORRECTION", quote: data.value ?? fact.value } } }, include: { sources: true } });
    });
  }
  async reviewFact(userId: string, id: string, confirm: boolean) {
    return this.db.$transaction(async tx => {
      await lock(tx, "profile:" + userId);
      const fact = await this.fact(tx, userId, id);
      if (confirm && fact.status === "REJECTED") throw new ConflictException("Correct the rejected fact before confirming.");
      if ((!confirm && fact.status === "REJECTED") || (confirm && fact.status === "USER_CONFIRMED")) return fact;
      return tx.candidateFact.update({ where: { id }, data: {
        status: confirm ? (fact.status === "USER_CORRECTED" ? "USER_CORRECTED" : "USER_CONFIRMED") : "REJECTED",
        ...(confirm ? { sources: { create: { type: "USER_CONFIRMATION" as const, quote: fact.value } } } : {}),
      }, include: { sources: true } });
    });
  }
  async sources(userId: string, id: string) {
    return (await this.fact(this.db, userId, id)).sources;
  }
  async importFacts(userId: string, resumeId: string) {
    return this.db.$transaction(async tx => {
      await lock(tx, "profile:" + userId);
      const resume = await tx.resume.findFirst({ where: { id: resumeId, userId }, include: { extraction: true } });
      if (!resume) throw missing();
      if (!resume.extraction || resume.status !== "COMPLETED") throw new ConflictException("Extraction is not ready.");
      const profile = await this.profile(tx, userId);
      const extraction = resume.extraction;
      const suggestions = suggestFacts(extraction);
      let count = await tx.candidateFact.count({ where: { profileId: profile.id } }), added = 0;
      for (const s of suggestions) {
        if (await tx.candidateFact.findUnique({ where: { importKey: s.importKey }, select: { id: true } })) continue;
        if (count >= 2000) throw new ConflictException("Fact limit reached.");
        const quote = extraction.text.slice(s.startOffset, s.endOffset);
        if (quote !== s.value) continue;
        await tx.candidateFact.create({ data: { profileId: profile.id, category: s.category, value: s.value,
          details: {}, importKey: s.importKey, sources: { create: [
            { type: "ORIGINAL_RESUME", resumeId },
            { type: s.type, resumeId, extractionId: extraction.id, page: s.page,
              startOffset: s.startOffset, endOffset: s.endOffset, quote, ocrPageConfidence: s.ocrPageConfidence }
          ] } } });
        count++; added++;
      }
      return { added };
    }, { timeout: 30000 });
  }
  private async withVersions<T>(userId: string, resumeId: string, fn: (tx: Tx, resume: {
    id: string; activeVersionId: string | null; extraction: { id: string; text: string };
  }) => Promise<T>) {
    return this.db.$transaction(async tx => {
      await lock(tx, "versions:" + resumeId);
      const resume = await tx.resume.findFirst({ where: { id: resumeId, userId }, include: { extraction: true } });
      if (!resume) throw missing();
      if (!resume.extraction || resume.status !== "COMPLETED") throw new ConflictException("Extraction is not ready.");
      const original = await tx.resumeVersion.findUnique({ where: { resumeId_number: { resumeId, number: 1 } } });
      if (!original) {
        const version = await tx.resumeVersion.create({ data: { resumeId, number: 1, title: "Original",
          description: "Original extracted content", kind: "ORIGINAL",
          content: json({ text: resume.extraction.text, facts: [], extractionId: resume.extraction.id }) } });
        await tx.resume.update({ where: { id: resumeId }, data: { activeVersionId: version.id } });
        resume.activeVersionId = version.id;
      }
      return fn(tx, { ...resume, extraction: resume.extraction });
    }, { timeout: 30000 });
  }
  async initialize(userId: string, resumeId: string) {
    return this.withVersions(userId, resumeId, async tx => tx.resumeVersion.findMany({ where: { resumeId }, orderBy: { number: "desc" },
      select: { id: true, number: true, title: true, description: true, kind: true, restoredFromId: true, createdAt: true } }));
  }
  async listVersions(userId: string, resumeId: string) {
    const resume = await this.db.resume.findFirst({ where: { id: resumeId, userId }, select: { activeVersionId: true } });
    if (!resume) throw missing();
    const versions = await this.db.resumeVersion.findMany({ where: { resumeId }, orderBy: { number: "desc" },
      select: { id: true, number: true, title: true, description: true, kind: true, restoredFromId: true, createdAt: true } });
    return { activeVersionId: resume.activeVersionId, versions };
  }
  private async version(tx: Tx, resumeId: string, id: string) {
    const v = await tx.resumeVersion.findFirst({ where: { id, resumeId } });
    if (!v) throw missing();
    return v;
  }
  async getVersion(userId: string, resumeId: string, id: string) {
    const v = await this.db.resumeVersion.findFirst({ where: { id, resumeId, resume: { userId } } });
    if (!v) throw missing();
    return v;
  }
  private async append(tx: Tx, resumeId: string, data: { title: string; description: string;
    kind: "USER_EDIT" | "RESTORE"; content: VersionContent; restoredFromId?: string }) {
    const last = await tx.resumeVersion.findFirst({ where: { resumeId }, orderBy: { number: "desc" }, select: { number: true } });
    const v = await tx.resumeVersion.create({ data: { resumeId, number: (last?.number ?? 0) + 1,
      ...data, content: json(data.content) } });
    await tx.resume.update({ where: { id: resumeId }, data: { activeVersionId: v.id } });
    return v;
  }
  async createVersion(userId: string, resumeId: string, body: unknown) {
    const data = parse(VersionInputSchema, body);
    return this.withVersions(userId, resumeId, async tx => {
      const ids = [...new Set(data.factIds)];
      const facts = await tx.candidateFact.findMany({ where: { id: { in: ids }, profile: { userId },
        status: { in: ["USER_CONFIRMED", "USER_CORRECTED"] } }, orderBy: { id: "asc" } });
      if (facts.length !== ids.length) throw new BadRequestException("Select only your confirmed facts.");
      const snapshots: SnapshotFact[] = facts.map(f => ({ id: f.id, category: f.category, value: f.value,
        details: f.details as Record<string,string>, status: f.status }));
      return this.append(tx, resumeId, { title: data.title, description: data.description, kind: "USER_EDIT",
        content: { text: data.text, facts: snapshots, extractionId: null } });
    });
  }
  async compare(userId: string, resumeId: string, a: string, b: string) {
    const [left, right] = await Promise.all([this.getVersion(userId, resumeId, a), this.getVersion(userId, resumeId, b)]);
    return compareVersions(left.content as unknown as VersionContent, right.content as unknown as VersionContent);
  }
  async restore(userId: string, resumeId: string, id: string, body: unknown) {
    const data = parse(RestoreInputSchema, body);
    return this.withVersions(userId, resumeId, async tx => {
      const old = await this.version(tx, resumeId, id);
      return this.append(tx, resumeId, { ...data, kind: "RESTORE", restoredFromId: old.id,
        content: old.content as unknown as VersionContent });
    });
  }
  async setActive(userId: string, resumeId: string, body: unknown) {
    const { versionId } = parse(ActiveVersionSchema, body);
    return this.withVersions(userId, resumeId, async tx => {
      await this.version(tx, resumeId, versionId);
      await tx.resume.update({ where: { id: resumeId }, data: { activeVersionId: versionId } });
      return { activeVersionId: versionId };
    });
  }
}

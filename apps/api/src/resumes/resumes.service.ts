import { BadRequestException, ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { basename, extname } from "node:path";
import { PrismaService } from "../prisma/prisma.service.js";
import { DocumentProcessor, DocumentType, maxUploadBytes, positiveSetting } from "./processor.service.js";
import { ResumeStorage } from "./storage.service.js";

export type UploadedDocument = { originalname: string; mimetype: string; size: number; buffer: Buffer };
const MIME = { PDF: "application/pdf", DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
export function validateMetadata(file?: UploadedDocument): { type: DocumentType; name: string } {
  if (!file?.buffer?.length) throw new BadRequestException("Choose a non-empty PDF or DOCX file.");
  if (file.size > maxUploadBytes()) throw new BadRequestException("File exceeds the upload limit.");
  const name = basename(file.originalname.replace(/\\/g, "/")).replace(/[\x00-\x1f\x7f]/g, "").trim().slice(0, 255);
  const ext = extname(name).toLowerCase();
  const type = ext === ".pdf" ? "PDF" : ext === ".docx" ? "DOCX" : null;
  if (!type || file.mimetype !== MIME[type]) throw new BadRequestException("Only PDF and DOCX files are supported.");
  const signature = type === "PDF" ? file.buffer.subarray(0, 5).toString() === "%PDF-"
    : file.buffer.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
  if (!signature) throw new BadRequestException("File contents do not match the selected type.");
  return { type, name };
}
const include = { file: true, extraction: true } as const;
function publicResume(r: {
  id: string; name: string; status: string; errorCode: string | null; createdAt: Date; updatedAt: Date;
  file: { originalName: string; type: string; size: number; pageCount: number | null } | null;
  extraction?: { method: string; warnings: unknown } | null;
}) {
  return { id: r.id, name: r.name, status: r.status, errorCode: r.errorCode, createdAt: r.createdAt,
    updatedAt: r.updatedAt, file: r.file && { originalName: r.file.originalName, type: r.file.type,
      size: r.file.size, pageCount: r.file.pageCount }, extraction: r.extraction && {
      method: r.extraction.method, warnings: r.extraction.warnings } };
}
@Injectable()
export class ResumesService {
  constructor(private readonly db: PrismaService, private readonly storage: ResumeStorage,
    private readonly processor: DocumentProcessor) {}
  async upload(userId: string, file?: UploadedDocument) {
    const { type, name } = validateMetadata(file);
    const data = file!.buffer;
    const checksum = createHash("sha256").update(data).digest("hex");
    const existing = await this.db.resume.findUnique({ where: { userId_checksum: { userId, checksum } }, select: { id: true } });
    if (existing) throw new ConflictException("This file is already in your resume library.");
    const key = await this.storage.put(data);
    let committed = false;
    try {
      let pageCount: number | null;
      try {
        const local = await this.storage.materialize(key);
        try { pageCount = await this.processor.validate(local.path, type); }
        finally { await local.release(); }
      }
      catch (error) {
        const code = (error as Error).message;
        if (code === "PROCESSOR_UNAVAILABLE" || code === "TIMEOUT") {
          throw new UnprocessableEntityException("Document validation is unavailable or timed out.");
        }
        if (error instanceof Error && "getStatus" in error) throw error;
        throw new UnprocessableEntityException(code === "ENCRYPTED" ? "Password-protected PDFs are unsupported."
          : code === "PAGE_LIMIT" ? "Document exceeds the page limit."
          : "Document is invalid, encrypted, or exceeds safe content limits.");
      }
      const result = await this.db.$transaction(async tx => {
        await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${userId}))`;
        const count = await tx.resume.count({ where: { userId } });
        const total = await tx.resumeFile.aggregate({ where: { resume: { userId } }, _sum: { size: true } });
        if (count >= positiveSetting("RESUME_USER_COUNT", 50, 1000) ||
          (total._sum.size || 0) + data.length > positiveSetting("RESUME_USER_MB", 250, 10000) * 1024 * 1024) {
          throw new ConflictException("Your resume storage quota has been reached.");
        }
        if (await tx.resume.findUnique({ where: { userId_checksum: { userId, checksum } } })) {
          throw new ConflictException("This file is already in your resume library.");
        }
        return tx.resume.create({ data: { userId, name: name.replace(/\.[^.]+$/, "").slice(0, 160) || "Resume",
          checksum, status: "QUEUED", file: { create: { storageKey: key, originalName: name, type,
            size: data.length, pageCount } }, job: { create: {} } }, include });
      });
      committed = true;
      return publicResume(result);
    } finally { if (!committed) await this.storage.remove(key).catch(() => {}); }
  }
  private async owned(userId: string, id: string) {
    const r = await this.db.resume.findFirst({ where: { id, userId }, include });
    if (!r?.file) throw new NotFoundException("Resume not found.");
    return r;
  }
  async list(userId: string, page: number, limit: number) {
    const [rows, total] = await this.db.$transaction([
      this.db.resume.findMany({ where: { userId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * limit, take: limit, include: { file: true } }),
      this.db.resume.count({ where: { userId } }),
    ]);
    return { items: rows.map(publicResume), total, page, limit };
  }
  async detail(userId: string, id: string) { return publicResume(await this.owned(userId, id)); }
  async text(userId: string, id: string) {
    const r = await this.owned(userId, id);
    if (!r.extraction) throw new ConflictException("Extraction is not available yet.");
    return { text: r.extraction.text, pages: r.extraction.pages, warnings: r.extraction.warnings, method: r.extraction.method };
  }
  async original(userId: string, id: string) {
    const r = await this.owned(userId, id);
    return { stream: this.storage.open(r.file!.storageKey), name: r.file!.originalName, mime: MIME[r.file!.type as DocumentType] };
  }
  async rename(userId: string, id: string, name: string) {
    await this.owned(userId, id);
    return publicResume(await this.db.resume.update({ where: { id }, data: { name: name.trim() }, include }));
  }
  async retry(userId: string, id: string) {
    await this.owned(userId, id);
    await this.db.$transaction(async tx => {
      const updated = await tx.resume.updateMany({ where: { id, userId, status: "FAILED" },
        data: { status: "QUEUED", errorCode: null } });
      if (!updated.count) throw new ConflictException("Only failed resumes can be retried.");
      await tx.processingJob.upsert({ where: { resumeId: id }, create: { resumeId: id },
        update: { leaseUntil: null, leaseToken: null, attempts: 0, availableAt: new Date() } });
    });
    return this.detail(userId, id);
  }
  async delete(userId: string, id: string) {
    const r = await this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"profile:" + userId}))`;
      await tx.$queryRaw`SELECT 1 AS locked FROM pg_advisory_xact_lock(hashtext(${"versions:" + id}))`;
      const owned = await tx.resume.findFirst({ where: { id, userId }, include });
      if (!owned?.file) throw new NotFoundException("Resume not found.");
      await tx.candidateFact.deleteMany({ where: { profile: { userId },
        sources: { some: { resumeId: id }, every: { resumeId: id } } } });
      await tx.resume.delete({ where: { id } });
      return owned;
    });
    // Failed filesystem removal is recovered by the orphan sweep.
    await this.storage.remove(r.file!.storageKey).catch(() => {});
  }
}

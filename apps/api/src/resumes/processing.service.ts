import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import { PrismaService } from "../prisma/prisma.service.js";
import { DocumentProcessor, DocumentType, positiveSetting } from "./processor.service.js";
import { ResumeStorage } from "./storage.service.js";

@Injectable()
export class ProcessingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ProcessingService.name);
  private timer?: NodeJS.Timeout;
  private active = 0;
  private ticking = false;
  private stopped = false;
  private lastCleanup = 0;
  constructor(private readonly db: PrismaService, private readonly processor: DocumentProcessor,
    private readonly storage: ResumeStorage) {}
  onModuleInit() {
    this.timer = setInterval(() => { void this.tick().catch(() => this.logger.warn("Resume queue tick failed; retrying.")); }, 2000);
    this.timer.unref();
  }
  onModuleDestroy() { this.stopped = true; if (this.timer) clearInterval(this.timer); }
  private async tick() {
    if (this.ticking || this.stopped) return;
    this.ticking = true;
    try {
      const limit = positiveSetting("RESUME_CONCURRENCY", 2, 8);
      const expired = { OR: [{ leaseUntil: null }, { leaseUntil: { lt: new Date() } }] };
      const exhausted = await this.db.processingJob.findMany({ where: { attempts: { gte: 3 }, ...expired }, take: 100 });
      for (const job of exhausted) {
        await this.db.$transaction(async tx => {
          const removed = await tx.processingJob.deleteMany({ where: { id: job.id, attempts: { gte: 3 }, ...expired } });
          if (removed.count) await tx.resume.update({ where: { id: job.resumeId },
            data: { status: "FAILED", errorCode: "PROCESSING_INTERRUPTED" } });
        });
      }
      while (this.active < limit && !this.stopped) {
        const token = randomUUID();
        const rows = await this.db.$queryRaw<{ id: string; resumeId: string }[]> 
          `WITH candidate AS (
             SELECT "id" FROM "ProcessingJob"
             WHERE "availableAt" <= now() AND "attempts" < 3 AND ("leaseUntil" IS NULL OR "leaseUntil" < now())
             ORDER BY "availableAt" FOR UPDATE SKIP LOCKED LIMIT 1
           ) UPDATE "ProcessingJob" j SET "leaseToken" = ${token},
             "leaseUntil" = now() + interval '5 minutes', "attempts" = j."attempts" + 1
           FROM candidate WHERE j."id" = candidate."id" RETURNING j."id", j."resumeId"`;
        if (!rows.length) break;
        this.active++;
        void this.process(rows[0].id, rows[0].resumeId, token)
          .catch(() => this.logger.warn("Resume job interrupted; lease will recover."))
          .finally(() => { this.active--; });
      }
      if (Date.now() - this.lastCleanup > 3600_000) {
        this.lastCleanup = Date.now();
        for (const key of await this.storage.oldKeys(24 * 3600_000)) {
          if (!(await this.db.resumeFile.findUnique({ where: { storageKey: key } }))) {
            await this.storage.remove(key).catch(() => {});
          }
        }
      }
    } finally { this.ticking = false; }
  }
  private async process(jobId: string, resumeId: string, token: string) {
    const resume = await this.db.resume.findUnique({ where: { id: resumeId }, include: { file: true } });
    if (!resume?.file) return;
    await this.db.resume.update({ where: { id: resumeId }, data: { status: "PROCESSING", errorCode: null } }).catch(() => {});
    let result: Awaited<ReturnType<DocumentProcessor["extract"]>> | undefined;
    let errorCode = "PROCESSING_FAILED";
    try {
      const local = await this.storage.materialize(resume.file.storageKey);
      try { result = await this.processor.extract(local.path, resume.file.type as DocumentType); }
      finally { await local.release(); }
    } catch (error) {
      const code = (error as Error).message;
      if (["TIMEOUT", "OCR_UNAVAILABLE", "EMPTY", "PAGE_LIMIT", "ZIP_LIMIT", "INVALID_DOCUMENT",
        "TEXT_LIMIT", "PROCESSOR_UNAVAILABLE", "IMAGE_LIMIT"].includes(code)) errorCode = code;
    }
    await this.db.$transaction(async (tx) => {
      const owned = await tx.processingJob.deleteMany({ where: { id: jobId, leaseToken: token } });
      if (!owned.count) return;
      if (result) {
        const extraction = await tx.resumeExtraction.upsert({ where: { resumeId }, create: { resumeId, text: result.text,
          method: result.method, pages: result.pages, warnings: result.warnings },
          update: { text: result.text, method: result.method, pages: result.pages, warnings: result.warnings } });
        const original = await tx.resumeVersion.findUnique({ where: { resumeId_number: { resumeId, number: 1 } } });
        if (!original) {
          const version = await tx.resumeVersion.create({ data: { resumeId, number: 1, title: "Original",
            description: "Original extracted content", kind: "ORIGINAL",
            content: { text: result.text, facts: [], extractionId: extraction.id } } });
          await tx.resume.update({ where: { id: resumeId }, data: { activeVersionId: version.id } });
        }
        await tx.resumeFile.update({ where: { resumeId }, data: { pageCount: result.pageCount } });
        await tx.resume.update({ where: { id: resumeId }, data: { status: "COMPLETED", errorCode: null } });
      } else {
        await tx.resume.update({ where: { id: resumeId }, data: { status: "FAILED", errorCode } });
      }
    }); // An interrupted transaction is reclaimed after its lease expires.
  }
}

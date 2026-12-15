CREATE TYPE "ResumeStatus" AS ENUM ('UPLOADED','QUEUED','PROCESSING','COMPLETED','FAILED');
CREATE TABLE "Resume" (
  "id" TEXT NOT NULL, "userId" TEXT NOT NULL, "name" VARCHAR(160) NOT NULL,
  "checksum" CHAR(64) NOT NULL, "status" "ResumeStatus" NOT NULL DEFAULT 'UPLOADED',
  "errorCode" VARCHAR(60), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Resume_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ResumeFile" (
  "id" TEXT NOT NULL, "resumeId" TEXT NOT NULL, "storageKey" TEXT NOT NULL,
  "originalName" VARCHAR(255) NOT NULL, "type" VARCHAR(8) NOT NULL, "size" INTEGER NOT NULL,
  "pageCount" INTEGER, CONSTRAINT "ResumeFile_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ResumeExtraction" (
  "id" TEXT NOT NULL, "resumeId" TEXT NOT NULL, "text" TEXT NOT NULL,
  "method" VARCHAR(12) NOT NULL, "pages" JSONB NOT NULL, "warnings" JSONB NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "ResumeExtraction_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "ProcessingJob" (
  "id" TEXT NOT NULL, "resumeId" TEXT NOT NULL, "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leaseUntil" TIMESTAMP(3), "leaseToken" TEXT, "attempts" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "ProcessingJob_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Resume_userId_checksum_key" ON "Resume"("userId","checksum");
CREATE INDEX "Resume_userId_createdAt_idx" ON "Resume"("userId","createdAt");
CREATE UNIQUE INDEX "ResumeFile_resumeId_key" ON "ResumeFile"("resumeId");
CREATE UNIQUE INDEX "ResumeFile_storageKey_key" ON "ResumeFile"("storageKey");
CREATE UNIQUE INDEX "ResumeExtraction_resumeId_key" ON "ResumeExtraction"("resumeId");
CREATE UNIQUE INDEX "ProcessingJob_resumeId_key" ON "ProcessingJob"("resumeId");
CREATE INDEX "ProcessingJob_availableAt_leaseUntil_idx" ON "ProcessingJob"("availableAt","leaseUntil");
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResumeFile" ADD CONSTRAINT "ResumeFile_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ResumeExtraction" ADD CONSTRAINT "ResumeExtraction_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProcessingJob" ADD CONSTRAINT "ProcessingJob_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

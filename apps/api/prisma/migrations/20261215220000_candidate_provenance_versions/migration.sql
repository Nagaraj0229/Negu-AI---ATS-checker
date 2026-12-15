-- CreateEnum
CREATE TYPE "FactCategory" AS ENUM ('PERSONAL', 'CONTACT', 'SUMMARY', 'EXPERIENCE', 'SKILL', 'EDUCATION', 'PROJECT', 'CERTIFICATION', 'ACHIEVEMENT', 'LANGUAGE', 'LINK', 'SECTION');

-- CreateEnum
CREATE TYPE "FactStatus" AS ENUM ('UNVERIFIED', 'USER_CONFIRMED', 'USER_CORRECTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "FactSourceType" AS ENUM ('ORIGINAL_RESUME', 'PDF_TEXT', 'DOCX_TEXT', 'OCR', 'USER_PROVIDED', 'USER_CORRECTION', 'USER_CONFIRMATION');

-- CreateEnum
CREATE TYPE "VersionKind" AS ENUM ('ORIGINAL', 'USER_EDIT', 'RESTORE');

-- AlterTable
ALTER TABLE "Resume" ADD COLUMN     "activeVersionId" TEXT;

-- CreateTable
CREATE TABLE "CandidateProfile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "displayName" VARCHAR(160),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CandidateFact" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "category" "FactCategory" NOT NULL,
    "value" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "status" "FactStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "importKey" CHAR(64),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CandidateFact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FactSource" (
    "id" TEXT NOT NULL,
    "factId" TEXT NOT NULL,
    "type" "FactSourceType" NOT NULL,
    "resumeId" TEXT,
    "extractionId" TEXT,
    "page" INTEGER,
    "startOffset" INTEGER,
    "endOffset" INTEGER,
    "quote" TEXT,
    "ocrPageConfidence" DOUBLE PRECISION,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FactSource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ResumeVersion" (
    "id" TEXT NOT NULL,
    "resumeId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "description" VARCHAR(1000) NOT NULL,
    "kind" "VersionKind" NOT NULL,
    "content" JSONB NOT NULL,
    "restoredFromId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ResumeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CandidateProfile_userId_key" ON "CandidateProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CandidateFact_importKey_key" ON "CandidateFact"("importKey");

-- CreateIndex
CREATE INDEX "CandidateFact_profileId_category_status_idx" ON "CandidateFact"("profileId", "category", "status");

-- CreateIndex
CREATE INDEX "FactSource_factId_idx" ON "FactSource"("factId");

-- CreateIndex
CREATE INDEX "FactSource_resumeId_idx" ON "FactSource"("resumeId");

-- CreateIndex
CREATE INDEX "FactSource_extractionId_idx" ON "FactSource"("extractionId");

-- CreateIndex
CREATE INDEX "ResumeVersion_resumeId_createdAt_idx" ON "ResumeVersion"("resumeId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ResumeVersion_resumeId_number_key" ON "ResumeVersion"("resumeId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Resume_activeVersionId_key" ON "Resume"("activeVersionId");

-- AddForeignKey
ALTER TABLE "Resume" ADD CONSTRAINT "Resume_activeVersionId_fkey" FOREIGN KEY ("activeVersionId") REFERENCES "ResumeVersion"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateProfile" ADD CONSTRAINT "CandidateProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CandidateFact" ADD CONSTRAINT "CandidateFact_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "CandidateProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactSource" ADD CONSTRAINT "FactSource_factId_fkey" FOREIGN KEY ("factId") REFERENCES "CandidateFact"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactSource" ADD CONSTRAINT "FactSource_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FactSource" ADD CONSTRAINT "FactSource_extractionId_fkey" FOREIGN KEY ("extractionId") REFERENCES "ResumeExtraction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ResumeVersion" ADD CONSTRAINT "ResumeVersion_resumeId_fkey" FOREIGN KEY ("resumeId") REFERENCES "Resume"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Historical snapshots cannot be updated. Deletion remains available to cascade
-- when the owning resume or account is deleted.
CREATE FUNCTION prevent_resume_version_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Resume versions are immutable';
END;
$$ LANGUAGE plpgsql;
CREATE TRIGGER resume_version_immutable BEFORE UPDATE ON "ResumeVersion"
FOR EACH ROW EXECUTE FUNCTION prevent_resume_version_update();

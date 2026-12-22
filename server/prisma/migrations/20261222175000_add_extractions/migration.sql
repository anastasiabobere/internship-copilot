-- CreateEnum
CREATE TYPE "ExtractionStatus" AS ENUM ('pending', 'done', 'failed');

-- AlterTable: add the column, fill it for existing jobs, then make it required.
-- The hash must match textHash() in src/dedupe.ts.
ALTER TABLE "Job" ADD COLUMN "textHash" TEXT;
UPDATE "Job" SET "textHash" = encode(sha256(convert_to("title" || E'\n' || "description", 'UTF8')), 'hex');
ALTER TABLE "Job" ALTER COLUMN "textHash" SET NOT NULL;

-- CreateTable
CREATE TABLE "Extraction" (
    "textHash" TEXT NOT NULL,
    "status" "ExtractionStatus" NOT NULL DEFAULT 'pending',
    "isInternship" BOOLEAN,
    "skills" TEXT[],
    "otherSkills" TEXT[],
    "location" TEXT,
    "deadline" DATE,
    "model" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),

    CONSTRAINT "Extraction_pkey" PRIMARY KEY ("textHash")
);

-- CreateIndex
CREATE INDEX "Extraction_status_idx" ON "Extraction"("status");

-- CreateIndex
CREATE INDEX "Job_textHash_idx" ON "Job"("textHash");

-- One pending row for each existing ad text.
INSERT INTO "Extraction" ("textHash", "skills", "otherSkills") SELECT DISTINCT "textHash", ARRAY[]::TEXT[], ARRAY[]::TEXT[] FROM "Job";

-- AddForeignKey
ALTER TABLE "Job" ADD CONSTRAINT "Job_textHash_fkey" FOREIGN KEY ("textHash") REFERENCES "Extraction"("textHash") ON DELETE RESTRICT ON UPDATE CASCADE;


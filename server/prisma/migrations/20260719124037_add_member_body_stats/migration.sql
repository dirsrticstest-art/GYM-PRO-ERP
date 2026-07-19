-- AlterTable
ALTER TABLE "Member" ADD COLUMN "barcode" TEXT;
ALTER TABLE "Member" ADD COLUMN "bmi" REAL;
ALTER TABLE "Member" ADD COLUMN "bodyFat" REAL;
ALTER TABLE "Member" ADD COLUMN "emergencyRelation" TEXT;
ALTER TABLE "Member" ADD COLUMN "height" REAL;
ALTER TABLE "Member" ADD COLUMN "progressPhotos" TEXT;
ALTER TABLE "Member" ADD COLUMN "weight" REAL;

-- CreateTable
CREATE TABLE "MemberBodyStat" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "memberId" TEXT NOT NULL,
    "height" REAL,
    "weight" REAL,
    "bmi" REAL,
    "bodyFat" REAL,
    "notes" TEXT,
    "recordedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MemberBodyStat_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "MemberBodyStat_memberId_idx" ON "MemberBodyStat"("memberId");

-- CreateIndex
CREATE INDEX "MemberBodyStat_recordedAt_idx" ON "MemberBodyStat"("recordedAt");

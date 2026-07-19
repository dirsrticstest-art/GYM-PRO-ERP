-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN "duration" INTEGER DEFAULT 0;
ALTER TABLE "Attendance" ADD COLUMN "staffNotes" TEXT;

-- CreateIndex
CREATE INDEX "Attendance_checkOut_idx" ON "Attendance"("checkOut");

-- CreateTable
CREATE TABLE "TrainerMember" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trainerId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "assignedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TrainerMember_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "TrainerMember_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TrainerSchedule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trainerId" TEXT NOT NULL,
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TrainerSchedule_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TrainerAvailability" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "trainerId" TEXT NOT NULL,
    "date" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isBooked" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "TrainerAvailability_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "GymClass" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL DEFAULT 'OTHER',
    "difficulty" TEXT NOT NULL DEFAULT 'ALL_LEVELS',
    "duration" INTEGER NOT NULL DEFAULT 60,
    "capacity" INTEGER NOT NULL DEFAULT 20,
    "maxWaitlist" INTEGER NOT NULL DEFAULT 10,
    "color" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);

-- CreateTable
CREATE TABLE "GymClassSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "classId" TEXT NOT NULL,
    "trainerId" TEXT NOT NULL,
    "title" TEXT,
    "date" DATETIME NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "duration" INTEGER NOT NULL DEFAULT 60,
    "location" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 20,
    "bookedCount" INTEGER NOT NULL DEFAULT 0,
    "waitlistCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "notes" TEXT,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "recurringRule" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME,
    CONSTRAINT "GymClassSession_classId_fkey" FOREIGN KEY ("classId") REFERENCES "GymClass" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GymClassSession_trainerId_fkey" FOREIGN KEY ("trainerId") REFERENCES "Trainer" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClassBooking" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BOOKED',
    "bookedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cancelledAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClassBooking_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GymClassSession" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ClassBooking_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WaitingList" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "sessionId" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'WAITING',
    "notified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WaitingList_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "GymClassSession" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "WaitingList_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Trainer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT,
    "employeeId" TEXT,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "avatar" TEXT,
    "address" TEXT,
    "nationalId" TEXT,
    "specialization" TEXT,
    "certifications" TEXT,
    "bio" TEXT,
    "yearsOfExperience" INTEGER,
    "hireDate" DATETIME,
    "employmentStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "salary" REAL,
    "hourlyRate" REAL,
    "commissionPct" REAL NOT NULL DEFAULT 50,
    "rating" REAL NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "workingHours" TEXT,
    "weeklySchedule" TEXT,
    "maxClients" INTEGER NOT NULL DEFAULT 20,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "deletedAt" DATETIME
);
INSERT INTO "new_Trainer" ("bio", "certifications", "commissionPct", "createdAt", "deletedAt", "email", "employeeId", "firstName", "hourlyRate", "id", "isActive", "lastName", "maxClients", "phone", "rating", "specialization", "updatedAt", "userId") SELECT "bio", "certifications", "commissionPct", "createdAt", "deletedAt", "email", "employeeId", "firstName", "hourlyRate", "id", "isActive", "lastName", "maxClients", "phone", "rating", "specialization", "updatedAt", "userId" FROM "Trainer";
DROP TABLE "Trainer";
ALTER TABLE "new_Trainer" RENAME TO "Trainer";
CREATE UNIQUE INDEX "Trainer_userId_key" ON "Trainer"("userId");
CREATE UNIQUE INDEX "Trainer_employeeId_key" ON "Trainer"("employeeId");
CREATE UNIQUE INDEX "Trainer_email_key" ON "Trainer"("email");
CREATE INDEX "Trainer_isActive_idx" ON "Trainer"("isActive");
CREATE INDEX "Trainer_specialization_idx" ON "Trainer"("specialization");
CREATE INDEX "Trainer_employmentStatus_idx" ON "Trainer"("employmentStatus");
CREATE INDEX "Trainer_deletedAt_idx" ON "Trainer"("deletedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "TrainerMember_trainerId_idx" ON "TrainerMember"("trainerId");

-- CreateIndex
CREATE INDEX "TrainerMember_memberId_idx" ON "TrainerMember"("memberId");

-- CreateIndex
CREATE INDEX "TrainerMember_status_idx" ON "TrainerMember"("status");

-- CreateIndex
CREATE UNIQUE INDEX "TrainerMember_trainerId_memberId_key" ON "TrainerMember"("trainerId", "memberId");

-- CreateIndex
CREATE INDEX "TrainerSchedule_trainerId_idx" ON "TrainerSchedule"("trainerId");

-- CreateIndex
CREATE INDEX "TrainerSchedule_dayOfWeek_idx" ON "TrainerSchedule"("dayOfWeek");

-- CreateIndex
CREATE INDEX "TrainerAvailability_trainerId_idx" ON "TrainerAvailability"("trainerId");

-- CreateIndex
CREATE INDEX "TrainerAvailability_date_idx" ON "TrainerAvailability"("date");

-- CreateIndex
CREATE INDEX "GymClass_category_idx" ON "GymClass"("category");

-- CreateIndex
CREATE INDEX "GymClass_isActive_idx" ON "GymClass"("isActive");

-- CreateIndex
CREATE INDEX "GymClass_deletedAt_idx" ON "GymClass"("deletedAt");

-- CreateIndex
CREATE INDEX "GymClassSession_classId_idx" ON "GymClassSession"("classId");

-- CreateIndex
CREATE INDEX "GymClassSession_trainerId_idx" ON "GymClassSession"("trainerId");

-- CreateIndex
CREATE INDEX "GymClassSession_date_idx" ON "GymClassSession"("date");

-- CreateIndex
CREATE INDEX "GymClassSession_status_idx" ON "GymClassSession"("status");

-- CreateIndex
CREATE INDEX "GymClassSession_deletedAt_idx" ON "GymClassSession"("deletedAt");

-- CreateIndex
CREATE INDEX "ClassBooking_sessionId_idx" ON "ClassBooking"("sessionId");

-- CreateIndex
CREATE INDEX "ClassBooking_memberId_idx" ON "ClassBooking"("memberId");

-- CreateIndex
CREATE INDEX "ClassBooking_status_idx" ON "ClassBooking"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ClassBooking_sessionId_memberId_key" ON "ClassBooking"("sessionId", "memberId");

-- CreateIndex
CREATE INDEX "WaitingList_sessionId_idx" ON "WaitingList"("sessionId");

-- CreateIndex
CREATE INDEX "WaitingList_memberId_idx" ON "WaitingList"("memberId");

-- CreateIndex
CREATE INDEX "WaitingList_status_idx" ON "WaitingList"("status");

-- CreateIndex
CREATE UNIQUE INDEX "WaitingList_sessionId_memberId_key" ON "WaitingList"("sessionId", "memberId");

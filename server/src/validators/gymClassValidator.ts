import { z } from "zod";

export const createClassSchema = z.object({
  name: z.string().min(1, "Class name is required").max(100),
  description: z.string().optional().nullable(),
  category: z.enum(["BODYBUILDING", "CROSSFIT", "HIIT", "YOGA", "CARDIO", "ZUMBA", "POWERLIFTING", "PILATES", "SPINNING", "BOXING", "DANCE", "OTHER"]).optional().default("OTHER"),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"]).optional().default("ALL_LEVELS"),
  duration: z.number().int().positive().optional().default(60),
  capacity: z.number().int().positive().optional().default(20),
  maxWaitlist: z.number().int().positive().optional().default(10),
  color: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const updateClassSchema = createClassSchema.partial();

export const createSessionSchema = z.object({
  classId: z.string().min(1, "Class ID is required"),
  trainerId: z.string().min(1, "Trainer ID is required"),
  title: z.string().optional().nullable(),
  date: z.string().min(1, "Date is required"),
  startTime: z.string().min(1, "Start time is required"),
  endTime: z.string().min(1, "End time is required"),
  duration: z.number().int().positive().optional().default(60),
  location: z.string().optional().nullable(),
  capacity: z.number().int().positive().optional().default(20),
  notes: z.string().optional().nullable(),
  isRecurring: z.boolean().optional().default(false),
  recurringRule: z.string().optional().nullable(),
});

export const updateSessionSchema = z.object({
  trainerId: z.string().optional(),
  title: z.string().optional().nullable(),
  date: z.string().optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  duration: z.number().int().positive().optional(),
  location: z.string().optional().nullable(),
  capacity: z.number().int().positive().optional(),
  status: z.enum(["SCHEDULED", "ONGOING", "COMPLETED", "CANCELLED", "RESCHEDULED"]).optional(),
  notes: z.string().optional().nullable(),
});

export const classQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  difficulty: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export const sessionQuerySchema = z.object({
  classId: z.string().optional(),
  trainerId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  status: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(200).optional().default(50),
  sortBy: z.string().optional().default("date"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export const bookingQuerySchema = z.object({
  memberId: z.string().optional(),
  sessionId: z.string().optional(),
  status: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export type CreateClassInput = z.infer<typeof createClassSchema>;
export type UpdateClassInput = z.infer<typeof updateClassSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

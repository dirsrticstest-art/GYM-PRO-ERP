import { z } from "zod";

export const createTrainerSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Invalid email").optional().nullable(),
  phone: z.string().optional().nullable(),
  avatar: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  nationalId: z.string().optional().nullable(),
  specialization: z.string().optional().nullable(),
  certifications: z.string().optional().nullable(),
  bio: z.string().optional().nullable(),
  yearsOfExperience: z.number().int().positive().optional().nullable(),
  hireDate: z.string().optional().nullable(),
  employmentStatus: z.enum(["ACTIVE", "INACTIVE", "ON_LEAVE", "TERMINATED"]).optional().default("ACTIVE"),
  salary: z.number().positive().optional().nullable(),
  hourlyRate: z.number().positive().optional().nullable(),
  commissionPct: z.number().min(0).max(100).optional().default(50),
  workingHours: z.string().optional().nullable(),
  weeklySchedule: z.string().optional().nullable(),
  maxClients: z.number().int().positive().optional().default(20),
  notes: z.string().optional().nullable(),
});

export const updateTrainerSchema = createTrainerSchema.partial();

export const trainerQuerySchema = z.object({
  search: z.string().optional(),
  specialization: z.string().optional(),
  employmentStatus: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const assignMemberSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
  notes: z.string().optional().nullable(),
});

export const createSessionSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
  scheduledAt: z.string().min(1, "Scheduled date/time is required"),
  duration: z.number().int().positive().optional().default(60),
  type: z.enum(["PERSONAL", "GROUP", "CONSULTATION", "ASSESSMENT"]).optional().default("PERSONAL"),
  notes: z.string().optional().nullable(),
  price: z.number().positive().optional().nullable(),
});

export const updateSessionSchema = z.object({
  scheduledAt: z.string().optional(),
  duration: z.number().int().positive().optional(),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "RESCHEDULED", "NO_SHOW"]).optional(),
  notes: z.string().optional().nullable(),
  rating: z.number().int().min(1).max(5).optional().nullable(),
  feedback: z.string().optional().nullable(),
  price: z.number().positive().optional().nullable(),
});

export const scheduleEntrySchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  isActive: z.boolean().optional().default(true),
});

export const availabilityEntrySchema = z.object({
  date: z.string().min(1),
  startTime: z.string().min(1),
  endTime: z.string().min(1),
  notes: z.string().optional().nullable(),
});

export type CreateTrainerInput = z.infer<typeof createTrainerSchema>;
export type UpdateTrainerInput = z.infer<typeof updateTrainerSchema>;
export type AssignMemberInput = z.infer<typeof assignMemberSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;

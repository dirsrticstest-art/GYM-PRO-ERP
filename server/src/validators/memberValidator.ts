import { z } from "zod";

export const createMemberSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Invalid email").optional().nullable(),
  phone: z.string().min(1, "Phone is required"),
  dateOfBirth: z.string().optional().nullable(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
  avatar: z.string().optional().nullable(),
  barcode: z.string().optional().nullable(),
  emergencyName: z.string().optional().nullable(),
  emergencyPhone: z.string().optional().nullable(),
  emergencyRelation: z.string().optional().nullable(),
  healthNotes: z.string().optional().nullable(),
  photoConsent: z.boolean().optional().default(false),
  idType: z.string().optional().nullable(),
  idNumber: z.string().optional().nullable(),
  occupation: z.string().optional().nullable(),
  referralSource: z.string().optional().nullable(),
  height: z.number().positive("Height must be positive").optional().nullable(),
  weight: z.number().positive("Weight must be positive").optional().nullable(),
  bodyFat: z.number().min(0).max(100).optional().nullable(),
  notes: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "EXPIRED"]).optional().default("ACTIVE"),
  joinDate: z.string().optional().nullable(),
  expiryDate: z.string().optional().nullable(),
  membershipPlanId: z.string().optional().nullable(),
});

export const updateMemberSchema = createMemberSchema.partial();

export const memberQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  gender: z.string().optional(),
  planId: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const createBodyStatSchema = z.object({
  height: z.number().positive().optional().nullable(),
  weight: z.number().positive().optional().nullable(),
  bodyFat: z.number().min(0).max(100).optional().nullable(),
  notes: z.string().optional().nullable(),
  recordedAt: z.string().optional(),
});

export type CreateMemberInput = z.infer<typeof createMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
export type MemberQueryInput = z.infer<typeof memberQuerySchema>;

import { z } from "zod";

export const checkInSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
  type: z.enum(["CHECK_IN", "CHECK_OUT"]).optional().default("CHECK_IN"),
  verificationMethod: z.enum(["QR", "BARCODE", "MANUAL", "FACE_ID", "CARD"]).optional().default("MANUAL"),
  notes: z.string().optional().nullable(),
});

export const checkOutSchema = z.object({
  notes: z.string().optional().nullable(),
});

export const manualCheckInSchema = z.object({
  memberId: z.string().min(1, "Member ID is required"),
  checkIn: z.string().optional(),
  verificationMethod: z.enum(["QR", "BARCODE", "MANUAL", "FACE_ID", "CARD"]).optional().default("MANUAL"),
  notes: z.string().optional().nullable(),
  staffNotes: z.string().optional().nullable(),
});

export const attendanceQuerySchema = z.object({
  search: z.string().optional(),
  memberId: z.string().optional(),
  type: z.string().optional(),
  verificationMethod: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  status: z.enum(["INSIDE", "CHECKED_OUT", "ALL"]).optional().default("ALL"),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("checkIn"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const updateAttendanceSchema = z.object({
  notes: z.string().optional().nullable(),
  staffNotes: z.string().optional().nullable(),
});

export type CheckInInput = z.infer<typeof checkInSchema>;
export type CheckOutInput = z.infer<typeof checkOutSchema>;
export type ManualCheckInInput = z.infer<typeof manualCheckInSchema>;
export type AttendanceQuery = z.infer<typeof attendanceQuerySchema>;
export type UpdateAttendanceInput = z.infer<typeof updateAttendanceSchema>;

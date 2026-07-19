import { z } from "zod";

export const createPlanSchema = z.object({
  name: z.string().min(1, "Plan name is required").max(200),
  description: z.string().optional().nullable(),
  durationDays: z.number().int().positive("Duration must be positive"),
  price: z.number().positive("Price must be positive"),
  discountPrice: z.number().positive().optional().nullable(),
  maxMembers: z.number().int().positive().optional().nullable(),
  features: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const updatePlanSchema = createPlanSchema.partial();

export const createMembershipSchema = z.object({
  memberId: z.string().min(1, "Member is required"),
  planId: z.string().min(1, "Plan is required"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  amountPaid: z.number().min(0).optional().default(0),
  discount: z.number().min(0).optional().default(0),
  tax: z.number().min(0).optional().default(0),
  totalAmount: z.number().min(0),
  paymentMethod: z.string().optional().default("CASH"),
  paymentStatus: z.string().optional().default("PENDING"),
  couponCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateMembershipSchema = z.object({
  planId: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  amountPaid: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  tax: z.number().min(0).optional(),
  totalAmount: z.number().min(0).optional(),
  paymentMethod: z.string().optional(),
  paymentStatus: z.string().optional(),
  couponCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const renewMembershipSchema = z.object({
  planId: z.string().min(1, "Plan is required"),
  startDate: z.string().optional(),
  amountPaid: z.number().min(0).optional().default(0),
  discount: z.number().min(0).optional().default(0),
  totalAmount: z.number().min(0),
  paymentMethod: z.string().optional().default("CASH"),
  couponCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const freezeMembershipSchema = z.object({
  frozenDays: z.number().int().positive("Freeze days must be positive"),
  reason: z.string().optional().nullable(),
});

export const createCouponSchema = z.object({
  code: z.string().min(1, "Code is required").max(50).toUpperCase(),
  description: z.string().optional().nullable(),
  type: z.enum(["PERCENTAGE", "FIXED"]).optional().default("PERCENTAGE"),
  value: z.number().positive("Value must be positive"),
  minPurchase: z.number().min(0).optional().default(0),
  maxDiscount: z.number().positive().optional().nullable(),
  usageLimit: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional().default(true),
  startsAt: z.string().optional(),
  expiresAt: z.string().optional().nullable(),
});

export const updateCouponSchema = createCouponSchema.partial();

export type CreatePlanInput = z.infer<typeof createPlanSchema>;
export type UpdatePlanInput = z.infer<typeof updatePlanSchema>;
export type CreateMembershipInput = z.infer<typeof createMembershipSchema>;
export type UpdateMembershipInput = z.infer<typeof updateMembershipSchema>;
export type RenewMembershipInput = z.infer<typeof renewMembershipSchema>;
export type FreezeMembershipInput = z.infer<typeof freezeMembershipSchema>;
export type CreateCouponInput = z.infer<typeof createCouponSchema>;
export type UpdateCouponInput = z.infer<typeof updateCouponSchema>;

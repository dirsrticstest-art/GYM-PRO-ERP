import { z } from "zod";

export const createLeadSchema = z.object({
  firstName: z.string().min(1, "First name required"),
  lastName: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  source: z.enum(["WEBSITE", "REFERRAL", "WALK_IN", "SOCIAL_MEDIA", "CALL", "EMAIL", "OTHER"]).optional().default("WEBSITE"),
  status: z.enum(["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"]).optional().default("NEW"),
  notes: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
});

export const updateLeadSchema = createLeadSchema.partial();

export const leadQuerySchema = z.object({
  search: z.string().optional(),
  status: z.string().optional(),
  source: z.string().optional(),
  assignedToId: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const convertLeadSchema = z.object({
  memberId: z.string().min(1, "Member ID required"),
});

export const createFollowUpSchema = z.object({
  leadId: z.string().optional().nullable(),
  memberId: z.string().optional().nullable(),
  customerId: z.string().optional().nullable(),
  type: z.enum(["CALL", "VISIT", "EMAIL", "RENEWAL", "FOLLOW_UP", "OTHER"]).optional().default("CALL"),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional().default("NORMAL"),
  title: z.string().min(1, "Title required"),
  description: z.string().optional().nullable(),
  assignedToId: z.string().optional().nullable(),
  dueAt: z.string().optional().nullable(),
});

export const updateFollowUpSchema = createFollowUpSchema.partial();

export const followUpQuerySchema = z.object({
  status: z.string().optional(),
  type: z.string().optional(),
  assignedToId: z.string().optional(),
  memberId: z.string().optional(),
  dueFrom: z.string().optional(),
  dueTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const createTicketSchema = z.object({
  memberId: z.string().optional().nullable(),
  customerId: z.string().optional().nullable(),
  subject: z.string().min(1, "Subject required"),
  description: z.string().optional().nullable(),
  category: z.enum(["GENERAL", "BILLING", "MEMBERSHIP", "TRAINING", "STORE", "COMPLAINT", "SUGGESTION"]).optional().default("GENERAL"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional().default("MEDIUM"),
  assignedToId: z.string().optional().nullable(),
});

export const updateTicketSchema = z.object({
  subject: z.string().optional(),
  description: z.string().optional().nullable(),
  category: z.string().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
  status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
  assignedToId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const ticketQuerySchema = z.object({
  status: z.string().optional(),
  priority: z.string().optional(),
  category: z.string().optional(),
  memberId: z.string().optional(),
  assignedToId: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const createCampaignSchema = z.object({
  name: z.string().min(1, "Name required"),
  type: z.enum(["EMAIL", "SMS", "WHATSAPP", "PROMOTION", "COUPON"]).optional().default("EMAIL"),
  subject: z.string().optional().nullable(),
  content: z.string().optional().nullable(),
  segmentId: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateCampaignSchema = createCampaignSchema.partial();

export const createSegmentSchema = z.object({
  name: z.string().min(1, "Name required"),
  description: z.string().optional().nullable(),
  criteria: z.string().optional().nullable(),
});

export const updateSegmentSchema = createSegmentSchema.partial();

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type CreateFollowUpInput = z.infer<typeof createFollowUpSchema>;
export type CreateTicketInput = z.infer<typeof createTicketSchema>;
export type CreateCampaignInput = z.infer<typeof createCampaignSchema>;

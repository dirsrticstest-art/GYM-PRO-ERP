import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import {
  createLeadSchema, updateLeadSchema, leadQuerySchema, convertLeadSchema,
  createFollowUpSchema, updateFollowUpSchema, followUpQuerySchema,
  createTicketSchema, updateTicketSchema, ticketQuerySchema,
  createCampaignSchema, updateCampaignSchema,
  createSegmentSchema, updateSegmentSchema,
} from "../validators/crmValidator";

export class CRMController {
  // ─── DASHBOARD ────────────────────────────────
  public getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const [totalMembers, activeMembers, totalLeads, newLeads, convertedLeads, openTickets, campaigns] = await Promise.all([
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.member.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      prisma.lead.count({ where: { deletedAt: null } }),
      prisma.lead.count({ where: { deletedAt: null, status: "NEW" } }),
      prisma.lead.count({ where: { deletedAt: null, status: "CONVERTED" } }),
      prisma.supportTicket.count({ where: { deletedAt: null, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.campaign.count({ where: { deletedAt: null } }),
    ]);

    const recentLeads = await prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { assignedTo: { select: { firstName: true, lastName: true } } } });
    const recentTickets = await prisma.supportTicket.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { member: { select: { firstName: true, lastName: true } } } });

    const topMembers = await prisma.member.findMany({ where: { deletedAt: null }, orderBy: { totalSpent: "desc" }, take: 10, select: { id: true, firstName: true, lastName: true, totalSpent: true, totalVisits: true, status: true } });

    res.json({ success: true, data: { totalMembers, activeMembers, totalLeads, newLeads, convertedLeads, openTickets, campaigns, recentLeads, recentTickets, topMembers } });
  });

  // ─── LEADS ────────────────────────────────────
  public listLeads = asyncHandler(async (req: Request, res: Response) => {
    const query = leadQuerySchema.parse(req.query);
    const { search, status, source, assignedToId, page, limit } = query;
    const where: any = { deletedAt: null };
    if (search) where.OR = [{ firstName: { contains: search } }, { lastName: { contains: search } }, { email: { contains: search } }, { phone: { contains: search } }];
    if (status) where.status = status;
    if (source) where.source = source;
    if (assignedToId) where.assignedToId = assignedToId;
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.lead.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: { assignedTo: { select: { id: true, firstName: true, lastName: true } } } }),
      prisma.lead.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getLead = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const lead = await prisma.lead.findFirst({ where: { id, deletedAt: null }, include: { assignedTo: { select: { firstName: true, lastName: true } }, followUps: { orderBy: { createdAt: "desc" } } } });
    if (!lead) throw new AppError("Lead not found", 404);
    res.json({ success: true, data: lead });
  });

  public createLead = asyncHandler(async (req: Request, res: Response) => {
    const data = createLeadSchema.parse(req.body);
    const lead = await prisma.lead.create({ data });
    res.status(201).json({ success: true, data: lead });
  });

  public updateLead = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.lead.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Lead not found", 404);
    const data = updateLeadSchema.parse(req.body);
    const lead = await prisma.lead.update({ where: { id }, data });
    res.json({ success: true, data: lead });
  });

  public deleteLead = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.lead.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Lead not found", 404);
    await prisma.lead.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Lead deleted" });
  });

  public convertLead = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = convertLeadSchema.parse(req.body);
    const lead = await prisma.lead.findFirst({ where: { id, deletedAt: null } });
    if (!lead) throw new AppError("Lead not found", 404);
    const member = await prisma.member.findFirst({ where: { id: data.memberId, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);
    const updated = await prisma.lead.update({ where: { id }, data: { status: "CONVERTED", convertedToId: data.memberId, convertedAt: new Date() } });
    res.json({ success: true, data: updated, message: "Lead converted to member" });
  });

  // ─── FOLLOW-UPS ──────────────────────────────
  public listFollowUps = asyncHandler(async (req: Request, res: Response) => {
    const query = followUpQuerySchema.parse(req.query);
    const { status, type, assignedToId, memberId, dueFrom, dueTo, page, limit } = query;
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (type) where.type = type;
    if (assignedToId) where.assignedToId = assignedToId;
    if (memberId) where.memberId = memberId;
    if (dueFrom || dueTo) { where.dueAt = {}; if (dueFrom) where.dueAt.gte = new Date(dueFrom); if (dueTo) where.dueAt.lte = new Date(dueTo); }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.followUp.findMany({ where, skip, take: limit, orderBy: { dueAt: "asc" }, include: { lead: { select: { firstName: true, lastName: true } }, member: { select: { firstName: true, lastName: true } }, assignedTo: { select: { firstName: true, lastName: true } } } }),
      prisma.followUp.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public createFollowUp = asyncHandler(async (req: Request, res: Response) => {
    const data = createFollowUpSchema.parse(req.body);
    const followUp = await prisma.followUp.create({ data: { ...data, dueAt: data.dueAt ? new Date(data.dueAt) : undefined } });
    res.status(201).json({ success: true, data: followUp });
  });

  public updateFollowUp = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.followUp.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Follow-up not found", 404);
    const data = updateFollowUpSchema.parse(req.body);
    const updateData: any = { ...data };
    if (data.dueAt !== undefined) updateData.dueAt = data.dueAt ? new Date(data.dueAt) : null;
    if ((data as any).status === "COMPLETED" && !existing.completedAt) updateData.completedAt = new Date();
    const followUp = await prisma.followUp.update({ where: { id }, data: updateData });
    res.json({ success: true, data: followUp });
  });

  public deleteFollowUp = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.followUp.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Follow-up not found", 404);
    await prisma.followUp.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Follow-up deleted" });
  });

  // ─── TICKETS ──────────────────────────────────
  public listTickets = asyncHandler(async (req: Request, res: Response) => {
    const query = ticketQuerySchema.parse(req.query);
    const { status, priority, category, memberId, assignedToId, page, limit } = query;
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (category) where.category = category;
    if (memberId) where.memberId = memberId;
    if (assignedToId) where.assignedToId = assignedToId;
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.supportTicket.findMany({ where, skip, take: limit, orderBy: { createdAt: "desc" }, include: { member: { select: { firstName: true, lastName: true } }, assignedTo: { select: { firstName: true, lastName: true } } } }),
      prisma.supportTicket.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public createTicket = asyncHandler(async (req: Request, res: Response) => {
    const data = createTicketSchema.parse(req.body);
    const ticket = await prisma.supportTicket.create({ data });
    res.status(201).json({ success: true, data: ticket });
  });

  public updateTicket = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.supportTicket.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Ticket not found", 404);
    const data = updateTicketSchema.parse(req.body);
    const updateData: any = { ...data };
    if ((data.status === "RESOLVED" || data.status === "CLOSED") && !existing.resolvedAt) updateData.resolvedAt = new Date();
    const ticket = await prisma.supportTicket.update({ where: { id }, data: updateData });
    res.json({ success: true, data: ticket });
  });

  public deleteTicket = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.supportTicket.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Ticket not found", 404);
    await prisma.supportTicket.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Ticket deleted" });
  });

  // ─── CAMPAIGNS ────────────────────────────────
  public listCampaigns = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.campaign.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" }, include: { segment: { select: { name: true } } } });
    res.json({ success: true, data: items });
  });

  public createCampaign = asyncHandler(async (req: Request, res: Response) => {
    const data = createCampaignSchema.parse(req.body);
    const campaign = await prisma.campaign.create({ data: { ...data, scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined } });
    res.status(201).json({ success: true, data: campaign });
  });

  public updateCampaign = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Campaign not found", 404);
    const data = updateCampaignSchema.parse(req.body);
    const updateData: any = { ...data };
    if (data.scheduledAt !== undefined) updateData.scheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;
    const campaign = await prisma.campaign.update({ where: { id }, data: updateData });
    res.json({ success: true, data: campaign });
  });

  public deleteCampaign = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.campaign.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Campaign not found", 404);
    await prisma.campaign.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Campaign deleted" });
  });

  // ─── SEGMENTS ─────────────────────────────────
  public listSegments = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.customerSegment.findMany({ where: { deletedAt: null }, include: { _count: { select: { campaigns: true } } } });
    res.json({ success: true, data: items });
  });

  public createSegment = asyncHandler(async (req: Request, res: Response) => {
    const data = createSegmentSchema.parse(req.body);
    const existing = await prisma.customerSegment.findUnique({ where: { name: data.name } });
    if (existing) throw new AppError("Segment name already exists", 409);
    const segment = await prisma.customerSegment.create({ data });
    res.status(201).json({ success: true, data: segment });
  });

  public updateSegment = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.customerSegment.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Segment not found", 404);
    const data = updateSegmentSchema.parse(req.body);
    const segment = await prisma.customerSegment.update({ where: { id }, data });
    res.json({ success: true, data: segment });
  });

  public deleteSegment = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.customerSegment.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Segment not found", 404);
    await prisma.customerSegment.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Segment deleted" });
  });

  // ─── ANALYTICS ────────────────────────────────
  public getAnalytics = asyncHandler(async (req: Request, res: Response) => {
    const [totalMembers, activeMembers, inactiveMembers, topSpenders, conversionRate, avgLifetimeValue] = await Promise.all([
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.member.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      prisma.member.count({ where: { deletedAt: null, status: { not: "ACTIVE" } } }),
      prisma.member.findMany({ where: { deletedAt: null }, orderBy: { totalSpent: "desc" }, take: 10, select: { firstName: true, lastName: true, totalSpent: true, status: true } }),
      Promise.resolve(0) as any,
      prisma.member.aggregate({ _sum: { lifetimeValue: true } }),
    ]);

    const totalLeads = await prisma.lead.count({ where: { deletedAt: null } });
    const convertedLeads = await prisma.lead.count({ where: { deletedAt: null, status: "CONVERTED" } });
    const lvAgg = await prisma.member.aggregate({ _sum: { lifetimeValue: true } });

    res.json({
      success: true,
      data: {
        totalMembers, activeMembers, inactiveMembers,
        retentionRate: totalMembers > 0 ? Math.round((activeMembers / totalMembers) * 100) : 0,
        conversionRate: totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0,
        avgLifetimeValue: totalMembers > 0 ? (lvAgg._sum.lifetimeValue || 0) / totalMembers : 0,
        topSpenders,
      },
    });
  });
}

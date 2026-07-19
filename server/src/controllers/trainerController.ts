import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import { trainerQuerySchema, assignMemberSchema, createSessionSchema, updateSessionSchema, scheduleEntrySchema, availabilityEntrySchema } from "../validators/trainerValidator";

export class TrainerController {
  // ─── TRAINER CRUD ────────────────────────────
  public list = asyncHandler(async (req: Request, res: Response) => {
    const query = trainerQuerySchema.parse(req.query);
    const { search, specialization, employmentStatus, isActive, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { firstName: { contains: search } }, { lastName: { contains: search } },
        { email: { contains: search } }, { phone: { contains: search } },
        { specialization: { contains: search } },
      ];
    }
    if (specialization) where.specialization = specialization;
    if (employmentStatus) where.employmentStatus = employmentStatus;
    if (isActive !== undefined) where.isActive = isActive;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.trainer.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { sessions: true, assignedMembers: { where: { status: "ACTIVE" } }, classSessions: { where: { status: "SCHEDULED" } } } },
        },
      }),
      prisma.trainer.count({ where }),
    ]);

    const formatted = items.map((t) => ({
      ...t, totalSessions: t._count.sessions, activeMembers: t._count.assignedMembers, upcomingClasses: t._count.classSessions, _count: undefined,
    }));

    res.json({ success: true, data: formatted, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const trainer = await prisma.trainer.findFirst({
      where: { id, deletedAt: null },
      include: {
        assignedMembers: { where: { status: "ACTIVE" }, include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, status: true, lastVisit: true } } } },
        schedule: { orderBy: { dayOfWeek: "asc" } },
        _count: { select: { sessions: true, classSessions: true } },
      },
    });
    if (!trainer) throw new AppError("Trainer not found", 404);
    res.json({ success: true, data: { ...trainer, totalSessions: trainer._count.sessions, totalClasses: trainer._count.classSessions, _count: undefined } });
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const data = req.body;
    if (data.email) {
      const existing = await prisma.trainer.findFirst({ where: { email: data.email } });
      if (existing) {
        if (!existing.deletedAt) throw new AppError("Email already in use", 409);
        data.deletedAt = undefined;
        const restored = await prisma.trainer.update({ where: { id: existing.id }, data: { ...data, deletedAt: null, isActive: true, employmentStatus: "ACTIVE" as const } });
        return res.json({ success: true, data: restored, message: "Trainer restored from archive" });
      }
    }
    if (data.hireDate) data.hireDate = new Date(data.hireDate);
    const trainer = await prisma.trainer.create({ data });
    res.status(201).json({ success: true, data: trainer });
  });

  public update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.trainer.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Trainer not found", 404);
    const data = req.body;
    if (data.hireDate) data.hireDate = new Date(data.hireDate);
    if (data.email && data.email !== existing.email) {
      const dup = await prisma.trainer.findUnique({ where: { email: data.email } });
      if (dup && dup.id !== id) throw new AppError("Email already in use", 409);
    }
    const trainer = await prisma.trainer.update({ where: { id }, data });
    res.json({ success: true, data: trainer });
  });

  public delete = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.trainer.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Trainer not found", 404);
    await prisma.trainer.update({ where: { id }, data: { deletedAt: new Date(), isActive: false, employmentStatus: "TERMINATED" } });
    res.json({ success: true, message: "Trainer deleted successfully" });
  });

  // ─── MEMBER ASSIGNMENT ───────────────────────
  public assignMember = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { memberId, notes } = assignMemberSchema.parse(req.body);
    const trainer = await prisma.trainer.findFirst({ where: { id, deletedAt: null } });
    if (!trainer) throw new AppError("Trainer not found", 404);
    const member = await prisma.member.findFirst({ where: { id: memberId, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);
    const existing = await prisma.trainerMember.findUnique({ where: { trainerId_memberId: { trainerId: id, memberId } } });
    if (existing && existing.status === "ACTIVE") throw new AppError("Member already assigned to this trainer", 409);
    if (existing) {
      const updated = await prisma.trainerMember.update({ where: { id: existing.id }, data: { status: "ACTIVE", endedAt: null, notes: notes || existing.notes } });
      return res.json({ success: true, data: updated });
    }
    const assignment = await prisma.trainerMember.create({ data: { trainerId: id, memberId, notes } });
    res.status(201).json({ success: true, data: assignment });
  });

  public unassignMember = asyncHandler(async (req: Request, res: Response) => {
    const { id, memberId } = req.params;
    const assignment = await prisma.trainerMember.findUnique({ where: { trainerId_memberId: { trainerId: id, memberId } } });
    if (!assignment || assignment.status !== "ACTIVE") throw new AppError("Active assignment not found", 404);
    await prisma.trainerMember.update({ where: { id: assignment.id }, data: { status: "INACTIVE", endedAt: new Date() } });
    res.json({ success: true, message: "Member unassigned from trainer" });
  });

  public listMembers = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const assignments = await prisma.trainerMember.findMany({
      where: { trainerId: id, status: "ACTIVE" },
      include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, status: true, lastVisit: true, totalVisits: true } } },
    });
    res.json({ success: true, data: assignments.map((a) => ({ ...a.member, assignmentId: a.id, assignedAt: a.assignedAt, notes: a.notes })) });
  });

  // ─── PRIVATE SESSIONS ────────────────────────
  public listSessions = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status, dateFrom, dateTo, page, limit } = req.query as any;
    const where: any = { trainerId: id, deletedAt: null };
    if (status) where.status = status;
    if (dateFrom || dateTo) { where.scheduledAt = {}; if (dateFrom) where.scheduledAt.gte = new Date(dateFrom as string); if (dateTo) where.scheduledAt.lte = new Date(dateTo as string); }
    const skip = ((parseInt(page as string) || 1) - 1) * (parseInt(limit as string) || 20);
    const take = parseInt(limit as string) || 20;

    const [items, total] = await Promise.all([
      prisma.trainerSession.findMany({
        where, skip, take, orderBy: { scheduledAt: "desc" },
        include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } } },
      }),
      prisma.trainerSession.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: parseInt(page as string) || 1, limit: take, total, totalPages: Math.ceil(total / take) } });
  });

  public createSession = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = createSessionSchema.parse(req.body);
    const trainer = await prisma.trainer.findFirst({ where: { id, deletedAt: null } });
    if (!trainer) throw new AppError("Trainer not found", 404);
    const member = await prisma.member.findFirst({ where: { id: data.memberId, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);

    const scheduledAt = new Date(data.scheduledAt);
    const endTime = new Date(scheduledAt.getTime() + data.duration * 60000);

    const conflict = await prisma.trainerSession.findFirst({
      where: {
        trainerId: id, deletedAt: null, status: { notIn: ["CANCELLED", "NO_SHOW"] },
        scheduledAt: { lt: endTime },
        AND: [
          { scheduledAt: { gte: new Date(scheduledAt.getTime() - 24 * 60 * 60000) } },
        ],
      },
      orderBy: { scheduledAt: "desc" },
    });
    if (conflict) {
      const existingEnd = new Date(conflict.scheduledAt.getTime() + conflict.duration * 60000);
      if (scheduledAt < existingEnd) {
        throw new AppError("Trainer already has a session during this time", 409);
      }
    }

    const memberConflict = await prisma.trainerSession.findFirst({
      where: {
        memberId: data.memberId, deletedAt: null, status: { notIn: ["CANCELLED", "NO_SHOW"] },
        scheduledAt: { gte: new Date(scheduledAt.getTime() - 24 * 60 * 60000), lt: endTime },
      },
    });
    if (memberConflict) {
      const conflictEnd = new Date(memberConflict.scheduledAt.getTime() + memberConflict.duration * 60000);
      if (scheduledAt < conflictEnd) {
        throw new AppError("Member already has a session scheduled during this time", 409);
      }
    }

    const session = await prisma.trainerSession.create({
      data: { trainerId: id, memberId: data.memberId, scheduledAt, duration: data.duration, type: data.type, notes: data.notes, price: data.price ?? trainer.hourlyRate },
      include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } } },
    });
    res.status(201).json({ success: true, data: session });
  });

  public updateSession = asyncHandler(async (req: Request, res: Response) => {
    const { id, sessionId } = req.params;
    const data = updateSessionSchema.parse(req.body);
    const session = await prisma.trainerSession.findFirst({ where: { id: sessionId, trainerId: id, deletedAt: null } });
    if (!session) throw new AppError("Session not found", 404);
    const updateData: any = { ...data };
    if (data.scheduledAt) updateData.scheduledAt = new Date(data.scheduledAt);
    if (data.status === "COMPLETED") updateData.completedAt = new Date();
    const updated = await prisma.trainerSession.update({ where: { id: sessionId }, data: updateData, include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } } } });
    res.json({ success: true, data: updated });
  });

  public deleteSession = asyncHandler(async (req: Request, res: Response) => {
    const { id, sessionId } = req.params;
    const session = await prisma.trainerSession.findFirst({ where: { id: sessionId, trainerId: id, deletedAt: null } });
    if (!session) throw new AppError("Session not found", 404);
    await prisma.trainerSession.update({ where: { id: sessionId }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Session deleted" });
  });

  // ─── SCHEDULE ─────────────────────────────────
  public getSchedule = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const schedule = await prisma.trainerSchedule.findMany({ where: { trainerId: id }, orderBy: { dayOfWeek: "asc" } });
    res.json({ success: true, data: schedule });
  });

  public setSchedule = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const entries = scheduleEntrySchema.array().parse(req.body);
    await prisma.trainerSchedule.deleteMany({ where: { trainerId: id } });
    if (entries.length > 0) {
      await prisma.trainerSchedule.createMany({ data: entries.map((e) => ({ ...e, trainerId: id, date: undefined, ...({}) })) });
    }
    const schedule = await prisma.trainerSchedule.findMany({ where: { trainerId: id }, orderBy: { dayOfWeek: "asc" } });
    res.json({ success: true, data: schedule, message: "Schedule updated" });
  });

  // ─── AVAILABILITY ─────────────────────────────
  public setAvailability = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const entries = availabilityEntrySchema.array().parse(req.body);
    await prisma.trainerAvailability.deleteMany({ where: { trainerId: id, date: { gte: new Date() }, isBooked: false } });
    if (entries.length > 0) {
      await prisma.trainerAvailability.createMany({ data: entries.map((e) => ({ ...e, trainerId: id, date: new Date(e.date) })) });
    }
    res.json({ success: true, message: "Availability updated" });
  });

  // ─── STATS & DASHBOARD ───────────────────────
  public getStats = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      totalSessions, completedSessions, cancelledSessions, upcomingSessions,
      activeMembers, rating, totalRevenue,
    ] = await Promise.all([
      prisma.trainerSession.count({ where: { trainerId: id, deletedAt: null } }),
      prisma.trainerSession.count({ where: { trainerId: id, status: "COMPLETED", deletedAt: null } }),
      prisma.trainerSession.count({ where: { trainerId: id, status: "CANCELLED", deletedAt: null } }),
      prisma.trainerSession.count({ where: { trainerId: id, scheduledAt: { gte: now }, deletedAt: null, status: "SCHEDULED" } }),
      prisma.trainerMember.count({ where: { trainerId: id, status: "ACTIVE" } }),
      prisma.trainer.findFirst({ where: { id }, select: { rating: true } }),
      prisma.trainerSession.aggregate({ where: { trainerId: id, status: "COMPLETED", deletedAt: null }, _sum: { price: true } }),
    ]);

    const monthlySessions = await prisma.trainerSession.count({ where: { trainerId: id, createdAt: { gte: monthStart }, deletedAt: null } });
    const ratingVal = rating?.rating || 0;

    const recentSessions = await prisma.trainerSession.findMany({
      where: { trainerId: id, deletedAt: null },
      orderBy: { scheduledAt: "desc" }, take: 5,
      include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, avatar: true } } },
    });

    res.json({
      success: true, data: {
        totalSessions, completedSessions, cancelledSessions, upcomingSessions, activeMembers,
        rating: ratingVal, totalRevenue: totalRevenue._sum.price || 0, monthlySessions, recentSessions,
      },
    });
  });

  public getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [totalTrainers, activeTrainers, todaySessions, upcomingSessions, topTrainers, popularSpecializations] = await Promise.all([
      prisma.trainer.count({ where: { deletedAt: null } }),
      prisma.trainer.count({ where: { isActive: true, employmentStatus: "ACTIVE", deletedAt: null } }),
      prisma.trainerSession.count({ where: { scheduledAt: { gte: todayStart }, status: "SCHEDULED", deletedAt: null } }),
      prisma.trainerSession.count({ where: { scheduledAt: { gte: now }, status: "SCHEDULED", deletedAt: null } }),
      prisma.trainer.findMany({ where: { deletedAt: null }, orderBy: { rating: "desc" }, take: 5, select: { id: true, firstName: true, lastName: true, specialization: true, rating: true, _count: { select: { sessions: true } } } }),
      prisma.trainer.groupBy({ by: ["specialization"], _count: { id: true }, where: { deletedAt: null, isActive: true }, orderBy: { _count: { id: "desc" } }, take: 5 }),
    ]);

    res.json({
      success: true, data: {
        totalTrainers, activeTrainers, todaySessions, upcomingSessions,
        topTrainers: topTrainers.map((t) => ({ ...t, totalSessions: t._count.sessions, _count: undefined })),
        popularSpecializations: popularSpecializations.filter((s) => s.specialization).map((s) => ({ specialization: s.specialization, count: s._count.id })),
      },
    });
  });
}

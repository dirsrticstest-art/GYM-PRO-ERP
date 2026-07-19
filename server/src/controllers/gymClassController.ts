import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import { createClassSchema, updateClassSchema, createSessionSchema, updateSessionSchema, classQuerySchema, sessionQuerySchema, bookingQuerySchema } from "../validators/gymClassValidator";

export class GymClassController {
  // ─── CLASS CRUD ──────────────────────────────
  public listClasses = asyncHandler(async (req: Request, res: Response) => {
    const query = classQuerySchema.parse(req.query);
    const { search, category, difficulty, isActive, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) { where.OR = [{ name: { contains: search } }, { description: { contains: search } }]; }
    if (category) where.category = category;
    if (difficulty) where.difficulty = difficulty;
    if (isActive !== undefined) where.isActive = isActive;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.gymClass.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { sessions: { where: { deletedAt: null } } } },
          sessions: { where: { date: { gte: new Date() }, status: "SCHEDULED", deletedAt: null }, orderBy: { date: "asc" }, take: 3, include: { trainer: { select: { id: true, firstName: true, lastName: true, avatar: true } } } },
        },
      }),
      prisma.gymClass.count({ where }),
    ]);

    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getClass = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const cls = await prisma.gymClass.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { sessions: { where: { deletedAt: null } } } },
        sessions: { where: { deletedAt: null }, orderBy: { date: "desc" }, take: 50, include: { trainer: { select: { id: true, firstName: true, lastName: true, avatar: true } }, _count: { select: { bookings: { where: { status: "BOOKED" } }, waitlist: { where: { status: "WAITING" } } } } } },
      },
    });
    if (!cls) throw new AppError("Class not found", 404);
    res.json({ success: true, data: cls });
  });

  public createClass = asyncHandler(async (req: Request, res: Response) => {
    const data = createClassSchema.parse(req.body);
    const cls = await prisma.gymClass.create({ data });
    res.status(201).json({ success: true, data: cls });
  });

  public updateClass = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = updateClassSchema.parse(req.body);
    const existing = await prisma.gymClass.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Class not found", 404);
    const cls = await prisma.gymClass.update({ where: { id }, data });
    res.json({ success: true, data: cls });
  });

  public deleteClass = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.gymClass.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Class not found", 404);
    await prisma.gymClass.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Class deleted" });
  });

  // ─── CLASS SESSIONS ──────────────────────────
  public listSessions = asyncHandler(async (req: Request, res: Response) => {
    const query = sessionQuerySchema.parse(req.query);
    const { classId, trainerId, dateFrom, dateTo, status, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (classId) where.classId = classId;
    if (trainerId) where.trainerId = trainerId;
    if (status) where.status = status;
    if (dateFrom || dateTo) { where.date = {}; if (dateFrom) where.date.gte = new Date(dateFrom); if (dateTo) where.date.lte = new Date(dateTo); }
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.gymClassSession.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: { class: { select: { id: true, name: true, category: true, color: true } }, trainer: { select: { id: true, firstName: true, lastName: true, avatar: true } } },
      }),
      prisma.gymClassSession.count({ where }),
    ]);

    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getSession = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const session = await prisma.gymClassSession.findFirst({
      where: { id, deletedAt: null },
      include: {
        class: true,
        trainer: { select: { id: true, firstName: true, lastName: true, avatar: true, specialization: true, rating: true } },
        bookings: { where: { status: "BOOKED" }, include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } } } },
        waitlist: { where: { status: "WAITING" }, include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, avatar: true } } }, orderBy: { joinedAt: "asc" } },
      },
    });
    if (!session) throw new AppError("Session not found", 404);
    res.json({ success: true, data: session });
  });

  public createSession = asyncHandler(async (req: Request, res: Response) => {
    const data = createSessionSchema.parse(req.body);
    const gymClass = await prisma.gymClass.findFirst({ where: { id: data.classId, deletedAt: null } });
    if (!gymClass) throw new AppError("Class not found", 404);
    const trainer = await prisma.trainer.findFirst({ where: { id: data.trainerId, deletedAt: null } });
    if (!trainer) throw new AppError("Trainer not found", 404);
    const session = await prisma.gymClassSession.create({
      data: { ...data, date: new Date(data.date), capacity: data.capacity || gymClass.capacity },
      include: { class: { select: { id: true, name: true, category: true } }, trainer: { select: { id: true, firstName: true, lastName: true } } },
    });
    res.status(201).json({ success: true, data: session });
  });

  public updateSession = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = updateSessionSchema.parse(req.body);
    const existing = await prisma.gymClassSession.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Session not found", 404);
    const updateData: any = { ...data };
    if (data.date) updateData.date = new Date(data.date);
    const session = await prisma.gymClassSession.update({ where: { id }, data: updateData, include: { class: { select: { id: true, name: true } }, trainer: { select: { id: true, firstName: true, lastName: true } } } });
    res.json({ success: true, data: session });
  });

  public deleteSession = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.gymClassSession.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Session not found", 404);
    await prisma.gymClassSession.update({ where: { id }, data: { deletedAt: new Date(), status: "CANCELLED" } });
    res.json({ success: true, message: "Session deleted" });
  });

  // ─── BOOKINGS ────────────────────────────────
  public bookSession = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const memberId = req.body.memberId || (req as any).user?.userId;
    if (!memberId) throw new AppError("Member ID is required", 400);

    const session = await prisma.gymClassSession.findFirst({ where: { id, deletedAt: null, status: { notIn: ["CANCELLED", "COMPLETED"] } } });
    if (!session) throw new AppError("Session not found or not available", 404);

    const member = await prisma.member.findFirst({ where: { id: memberId, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);

    const activeMembership = await prisma.membership.findFirst({ where: { memberId, status: "ACTIVE", endDate: { gte: new Date() }, deletedAt: null } });
    if (!activeMembership) throw new AppError("Active membership required to book classes", 403);

    const existingBooking = await prisma.classBooking.findUnique({ where: { sessionId_memberId: { sessionId: id, memberId } } });
    if (existingBooking && existingBooking.status === "BOOKED") throw new AppError("Already booked for this session", 409);

    const sessionDate = new Date(session.date);
    const sessionStart = new Date(sessionDate);
    const [startH, startM] = session.startTime.split(":").map(Number);
    sessionStart.setHours(startH, startM, 0, 0);
    const sessionEnd = new Date(sessionStart.getTime() + session.duration * 60000);

    const timeConflict = await prisma.classBooking.findFirst({
      where: { memberId, status: "BOOKED", session: { deletedAt: null, status: { notIn: ["CANCELLED", "COMPLETED"] } } },
      include: { session: true },
    });
    if (timeConflict) {
      const otherDate = new Date(timeConflict.session.date);
      const otherStart = new Date(otherDate);
      const [oH, oM] = timeConflict.session.startTime.split(":").map(Number);
      otherStart.setHours(oH, oM, 0, 0);
      const otherEnd = new Date(otherStart.getTime() + timeConflict.session.duration * 60000);
      if (sessionStart < otherEnd && sessionEnd > otherStart) {
        throw new AppError("Member already has a class booked during this time slot", 409);
      }
    }

    if (session.bookedCount >= session.capacity) {
      const waiting = await prisma.waitingList.findUnique({ where: { sessionId_memberId: { sessionId: id, memberId } } });
      if (waiting && waiting.status === "WAITING") throw new AppError("Already on waiting list", 409);
      await prisma.waitingList.create({ data: { sessionId: id, memberId } });
      await prisma.gymClassSession.update({ where: { id }, data: { waitlistCount: { increment: 1 } } });
      return res.status(201).json({ success: true, message: "Session full. Added to waiting list.", data: { waitlisted: true } });
    }

    if (existingBooking) {
      await prisma.classBooking.update({ where: { id: existingBooking.id }, data: { status: "BOOKED", cancelledAt: null } });
    } else {
      await prisma.classBooking.create({ data: { sessionId: id, memberId } });
    }
    await prisma.gymClassSession.update({ where: { id }, data: { bookedCount: { increment: 1 } } });

    res.status(201).json({ success: true, message: "Class booked successfully", data: { booked: true } });
  });

  public cancelBooking = asyncHandler(async (req: Request, res: Response) => {
    const { id, bookingId } = req.params;
    const booking = await prisma.classBooking.findFirst({ where: { id: bookingId, sessionId: id, status: "BOOKED" } });
    if (!booking) throw new AppError("Booking not found", 404);

    await prisma.classBooking.update({ where: { id: bookingId }, data: { status: "CANCELLED", cancelledAt: new Date() } });
    await prisma.gymClassSession.update({ where: { id }, data: { bookedCount: { decrement: 1 } } });

    // Promote from waiting list
    const nextInLine = await prisma.waitingList.findFirst({ where: { sessionId: id, status: "WAITING" }, orderBy: { joinedAt: "asc" } });
    if (nextInLine) {
      await prisma.waitingList.update({ where: { id: nextInLine.id }, data: { status: "NOTIFIED", notified: true } });
      await prisma.classBooking.create({ data: { sessionId: id, memberId: nextInLine.memberId } });
      await prisma.gymClassSession.update({ where: { id }, data: { bookedCount: { increment: 1 }, waitlistCount: { decrement: 1 } } });
    }

    res.json({ success: true, message: "Booking cancelled" });
  });

  public listBookings = asyncHandler(async (req: Request, res: Response) => {
    const query = bookingQuerySchema.parse(req.query);
    const { memberId, sessionId, status, page, limit } = query;
    const where: any = {};
    if (memberId) where.memberId = memberId;
    if (sessionId) where.sessionId = sessionId;
    if (status) where.status = status;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.classBooking.findMany({
        where, skip, take: limit, orderBy: { bookedAt: "desc" },
        include: { member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } }, session: { include: { class: { select: { id: true, name: true, category: true, color: true } }, trainer: { select: { id: true, firstName: true, lastName: true } } } } },
      }),
      prisma.classBooking.count({ where }),
    ]);

    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  // ─── DASHBOARD STATS ─────────────────────────
  public getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [totalClasses, activeClasses, todaySessions, upcomingSessions, totalBookings, popular] = await Promise.all([
      prisma.gymClass.count({ where: { deletedAt: null } }),
      prisma.gymClass.count({ where: { isActive: true, deletedAt: null } }),
      prisma.gymClassSession.count({ where: { date: { gte: todayStart }, status: { notIn: ["CANCELLED", "COMPLETED"] }, deletedAt: null } }),
      prisma.gymClassSession.count({ where: { date: { gte: now }, status: "SCHEDULED", deletedAt: null } }),
      prisma.classBooking.count({ where: { status: "BOOKED" } }),
      prisma.gymClass.groupBy({ by: ["category"], _count: { id: true }, where: { isActive: true, deletedAt: null }, orderBy: { _count: { id: "desc" } }, take: 5 }),
    ]);

    res.json({ success: true, data: { totalClasses, activeClasses, todaySessions, upcomingSessions, totalBookings, popularCategories: popular.filter((c) => c.category).map((c) => ({ category: c.category, count: c._count.id })) } });
  });
}

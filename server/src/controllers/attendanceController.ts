import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import { attendanceQuerySchema, updateAttendanceSchema } from "../validators/attendanceValidator";

export class AttendanceController {
  public list = asyncHandler(async (req: Request, res: Response) => {
    const query = attendanceQuerySchema.parse(req.query);
    const { search, memberId, type, verificationMethod, dateFrom, dateTo, status, page, limit, sortBy, sortOrder } = query;

    const where: any = { deletedAt: null };
    if (search) {
      where.member = {
        OR: [
          { firstName: { contains: search } },
          { lastName: { contains: search } },
          { memberId: { contains: search } },
          { phone: { contains: search } },
          { barcode: { contains: search } },
        ],
      };
    }
    if (memberId) where.memberId = memberId;
    if (type) where.type = type;
    if (verificationMethod) where.verificationMethod = verificationMethod;
    if (status === "INSIDE") where.checkOut = null;
    if (status === "CHECKED_OUT") where.checkOut = { not: null };
    if (dateFrom || dateTo) {
      where.checkIn = {};
      if (dateFrom) where.checkIn.gte = new Date(dateFrom);
      if (dateTo) where.checkIn.lte = new Date(dateTo);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.attendance.findMany({
        where, skip, take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, barcode: true, totalVisits: true, lastVisit: true } },
        },
      }),
      prisma.attendance.count({ where }),
    ]);

    const formatted = items.map((a) => ({
      ...a,
      duration: a.checkOut && a.checkIn
        ? Math.round((a.checkOut.getTime() - a.checkIn.getTime()) / 60000)
        : null,
    }));

    res.json({ success: true, data: formatted, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const record = await prisma.attendance.findFirst({
      where: { id, deletedAt: null },
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, barcode: true, totalVisits: true, lastVisit: true } },
      },
    });
    if (!record) throw new AppError("Attendance record not found", 404);
    const duration = record.checkOut && record.checkIn
      ? Math.round((record.checkOut.getTime() - record.checkIn.getTime()) / 60000)
      : null;
    res.json({ success: true, data: { ...record, duration } });
  });

  public getByMember = asyncHandler(async (req: Request, res: Response) => {
    const { memberId } = req.params;
    const query = attendanceQuerySchema.parse(req.query);
    const { page, limit, dateFrom, dateTo } = query;

    const where: any = { memberId, deletedAt: null };
    if (dateFrom || dateTo) {
      where.checkIn = {};
      if (dateFrom) where.checkIn.gte = new Date(dateFrom);
      if (dateTo) where.checkIn.lte = new Date(dateTo);
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.attendance.findMany({
        where, skip, take: limit,
        orderBy: { checkIn: "desc" },
        include: {
          member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
        },
      }),
      prisma.attendance.count({ where }),
    ]);

    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public checkIn = asyncHandler(async (req: Request, res: Response) => {
    const { memberId, verificationMethod, notes } = req.body;
    const userId = (req as any).user?.userId;

    const member = await prisma.member.findFirst({ where: { id: memberId, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);

    const activeMembership = await prisma.membership.findFirst({
      where: {
        memberId,
        deletedAt: null,
        status: "ACTIVE",
        endDate: { gte: new Date() },
      },
    });
    if (!activeMembership) throw new AppError("No active membership found. Member cannot check in.", 403);

    if (activeMembership.frozenAt && activeMembership.frozenUntil) {
      const now = new Date();
      if (now >= activeMembership.frozenAt && now <= activeMembership.frozenUntil) {
        throw new AppError("Membership is frozen. Member cannot check in.", 403);
      }
    }

    const activeSession = await prisma.attendance.findFirst({
      where: { memberId, checkOut: null, deletedAt: null },
    });
    if (activeSession) throw new AppError("Member already checked in. Please check out first.", 409);

    const record = await prisma.attendance.create({
      data: {
        memberId,
        checkIn: new Date(),
        type: "CHECK_IN",
        verificationMethod: verificationMethod || "MANUAL",
        verifiedBy: userId,
        notes: notes || null,
      },
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, totalVisits: true, lastVisit: true } },
      },
    });

    await prisma.member.update({
      where: { id: memberId },
      data: {
        lastVisit: new Date(),
        totalVisits: { increment: 1 },
        status: "ACTIVE",
      },
    });

    try {
      const io = req.app.get("io");
      if (io) io.emit("attendance:checkin", { memberId, memberName: `${member.firstName} ${member.lastName}` });
    } catch {}

    res.status(201).json({ success: true, data: record, message: "Check-in successful" });
  });

  public checkOut = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    const record = await prisma.attendance.findFirst({
      where: { id, checkOut: null, deletedAt: null },
    });
    if (!record) throw new AppError("Active attendance record not found", 404);

    const now = new Date();
    const duration = Math.round((now.getTime() - record.checkIn.getTime()) / 60000);

    const updated = await prisma.attendance.update({
      where: { id },
      data: {
        checkOut: now,
        duration,
        type: "CHECK_OUT",
        verifiedBy: userId,
        notes: req.body.notes || record.notes,
      },
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
      },
    });

    try {
      const io = req.app.get("io");
      if (io) io.emit("attendance:checkout", { memberId: record.memberId });
    } catch {}

    res.json({ success: true, data: updated, message: "Check-out successful" });
  });

  public quickCheckOut = asyncHandler(async (req: Request, res: Response) => {
    const { memberId } = req.params;
    const userId = (req as any).user?.userId;

    const record = await prisma.attendance.findFirst({
      where: { memberId, checkOut: null, deletedAt: null },
    });
    if (!record) throw new AppError("No active session found for this member", 404);

    const now = new Date();
    const duration = Math.round((now.getTime() - record.checkIn.getTime()) / 60000);

    const updated = await prisma.attendance.update({
      where: { id: record.id },
      data: {
        checkOut: now,
        duration,
        type: "CHECK_OUT",
        verifiedBy: userId,
        notes: req.body.notes || record.notes,
      },
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
      },
    });

    res.json({ success: true, data: updated, message: "Check-out successful" });
  });

  public update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = updateAttendanceSchema.parse(req.body);

    const existing = await prisma.attendance.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Attendance record not found", 404);

    const updated = await prisma.attendance.update({
      where: { id },
      data,
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
      },
    });

    res.json({ success: true, data: updated });
  });

  public delete = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.attendance.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Attendance record not found", 404);

    await prisma.attendance.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    if (existing.memberId) {
      const activeCount = await prisma.attendance.count({
        where: { memberId: existing.memberId, checkOut: null, deletedAt: null },
      });
      if (activeCount === 0) {
        const totalCount = await prisma.attendance.count({
          where: { memberId: existing.memberId, deletedAt: null },
        });
        await prisma.member.update({
          where: { id: existing.memberId },
          data: { totalVisits: totalCount },
        });
      }
    }

    res.json({ success: true, message: "Attendance record deleted" });
  });

  public getToday = asyncHandler(async (_req: Request, res: Response) => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const [todayCheckIns, todayCheckOuts, currentlyInside, totalToday] = await Promise.all([
      prisma.attendance.count({
        where: { checkIn: { gte: todayStart, lte: todayEnd }, deletedAt: null },
      }),
      prisma.attendance.count({
        where: { checkOut: { gte: todayStart, lte: todayEnd }, deletedAt: null },
      }),
      prisma.attendance.count({
        where: { checkOut: null, deletedAt: null },
      }),
      prisma.attendance.findMany({
        where: { checkIn: { gte: todayStart, lte: todayEnd }, deletedAt: null },
        orderBy: { checkIn: "desc" },
        take: 50,
        include: {
          member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
        },
      }),
    ]);

    res.json({
      success: true,
      data: {
        todayCheckIns,
        todayCheckOuts,
        currentlyInside,
        totalToday,
        records: totalToday,
        peakHour: await this.getPeakHour(todayStart, todayEnd),
      },
    });
  });

  public getCurrentInside = asyncHandler(async (_req: Request, res: Response) => {
    const records = await prisma.attendance.findMany({
      where: { checkOut: null, deletedAt: null },
      orderBy: { checkIn: "desc" },
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, barcode: true, totalVisits: true, lastVisit: true } },
      },
    });
    res.json({ success: true, data: records, count: records.length });
  });

  public getStats = asyncHandler(async (req: Request, res: Response) => {
    const { period } = req.query;
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case "week":
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 7);
        break;
      case "month":
        startDate = new Date(now);
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case "year":
        startDate = new Date(now);
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      default:
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
    }

    const totalCheckIns = await prisma.attendance.count({
      where: { checkIn: { gte: startDate }, deletedAt: null },
    });

    const totalCheckOuts = await prisma.attendance.count({
      where: { checkOut: { gte: startDate }, deletedAt: null },
    });

    const uniqueMembers = await prisma.attendance.groupBy({
      by: ["memberId"],
      where: { checkIn: { gte: startDate }, deletedAt: null },
    });

    const avgDaily = Math.round(totalCheckIns / Math.max(1, Math.ceil((now.getTime() - startDate.getTime()) / 86400000)));

    const peakHour = await this.getPeakHour(startDate, now);

    const [expiredCount, frozenCount] = await Promise.all([
      prisma.membership.count({
        where: { status: "EXPIRED", endDate: { lt: now }, deletedAt: null },
      }),
      prisma.membership.count({
        where: { status: "FROZEN", deletedAt: null },
      }),
    ]);

    res.json({
      success: true,
      data: {
        totalCheckIns, totalCheckOuts, uniqueMembers: uniqueMembers.length,
        averageDailyAttendance: avgDaily, peakHour, expiredMembers: expiredCount,
        frozenMembers: frozenCount, period: period || "today",
      },
    });
  });

  private async getPeakHour(start: Date, end: Date) {
    const records = await prisma.attendance.findMany({
      where: { checkIn: { gte: start, lte: end }, deletedAt: null },
      select: { checkIn: true },
    });

    const hourCounts: Record<number, number> = {};
    for (const r of records) {
      const hour = r.checkIn.getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    }

    let peakHour = -1;
    let maxCount = 0;
    for (const [hour, count] of Object.entries(hourCounts)) {
      if (count > maxCount) { maxCount = count; peakHour = Number(hour); }
    }

    return peakHour >= 0 ? { hour: peakHour, count: maxCount, label: `${peakHour}:00 - ${peakHour + 1}:00` } : null;
  }

  public searchMember = asyncHandler(async (req: Request, res: Response) => {
    const { q } = req.query;
    if (!q || String(q).length < 1) throw new AppError("Search query is required", 400);

    const members = await prisma.member.findMany({
      where: {
        deletedAt: null,
        OR: [
          { memberId: { contains: String(q) } },
          { firstName: { contains: String(q) } },
          { lastName: { contains: String(q) } },
          { phone: { contains: String(q) } },
          { barcode: { contains: String(q) } },
          { email: { contains: String(q) } },
        ],
      },
      take: 20,
      orderBy: { firstName: "asc" },
      include: {
        memberships: {
          where: { status: "ACTIVE", endDate: { gte: new Date() }, deletedAt: null },
          take: 1,
          include: { plan: { select: { id: true, name: true } } },
        },
        attendances: {
          where: { checkOut: null, deletedAt: null },
          take: 1,
        },
      },
    });

    const formatted = members.map((m) => ({
      id: m.id, memberId: m.memberId, firstName: m.firstName, lastName: m.lastName,
      email: m.email, phone: m.phone, avatar: m.avatar, barcode: m.barcode,
      status: m.status, totalVisits: m.totalVisits, lastVisit: m.lastVisit,
      activeMembership: m.memberships[0]
        ? { id: m.memberships[0].id, planName: m.memberships[0].plan.name, endDate: m.memberships[0].endDate, frozenUntil: m.memberships[0].frozenUntil }
        : null,
      isInside: m.attendances.length > 0,
    }));

    res.json({ success: true, data: formatted });
  });
}

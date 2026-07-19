import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import {
  createMemberSchema,
  updateMemberSchema,
  memberQuerySchema,
  createBodyStatSchema,
} from "../validators/memberValidator";

export class MemberController {
  public list = asyncHandler(async (req: Request, res: Response) => {
    const query = memberQuerySchema.parse(req.query);
    const { search, status, gender, planId, dateFrom, dateTo, page, limit, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    const where: any = { deletedAt: null };

    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { memberId: { contains: search } },
      ];
    }
    if (status) where.status = status;
    if (gender) where.gender = gender;
    if (planId) {
      where.memberships = { some: { planId, status: "ACTIVE" } };
    }
    if (dateFrom || dateTo) {
      where.joinDate = {} as any;
      if (dateFrom) (where.joinDate as any).gte = new Date(dateFrom);
      if (dateTo) (where.joinDate as any).lte = new Date(dateTo);
    }

    const [members, total] = await Promise.all([
      prisma.member.findMany({
        where: where as any,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          memberships: {
            where: { status: "ACTIVE", deletedAt: null },
            include: { plan: true },
            take: 1,
          },
        },
      }),
      prisma.member.count({ where: where as any }),
    ]);

    const formatted = members.map((m) => ({
      id: m.id,
      memberId: m.memberId,
      firstName: m.firstName,
      lastName: m.lastName,
      email: m.email,
      phone: m.phone,
      gender: m.gender,
      avatar: m.avatar,
      status: m.status,
      joinDate: m.joinDate,
      lastVisit: m.lastVisit,
      totalVisits: m.totalVisits,
      currentPlan: m.memberships[0]
        ? { id: m.memberships[0].id, name: m.memberships[0].plan.name, endDate: m.memberships[0].endDate }
        : null,
    }));

    res.json({
      success: true,
      data: formatted,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const data = createMemberSchema.parse(req.body);
    const memberId = `M${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 5).toUpperCase()}`;

    const bmi =
      data.height && data.weight
        ? parseFloat((data.weight / ((data.height / 100) * (data.height / 100))).toFixed(1))
        : null;

    const member = await prisma.member.create({
      data: {
        memberId,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email || null,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
        gender: data.gender || null,
        address: data.address || null,
        city: data.city || null,
        state: data.state || null,
        zipCode: data.zipCode || null,
        avatar: data.avatar || null,
        barcode: data.barcode || null,
        emergencyName: data.emergencyName || null,
        emergencyPhone: data.emergencyPhone || null,
        emergencyRelation: data.emergencyRelation || null,
        healthNotes: data.healthNotes || null,
        photoConsent: data.photoConsent ?? false,
        idType: data.idType || null,
        idNumber: data.idNumber || null,
        occupation: data.occupation || null,
        referralSource: data.referralSource || null,
        height: data.height || null,
        weight: data.weight || null,
        bmi,
        bodyFat: data.bodyFat || null,
        status: data.status || "ACTIVE",
        joinDate: data.joinDate ? new Date(data.joinDate) : new Date(),
        expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
        notes: data.notes || null,
        createdBy: req.user?.userId || null,
      },
    });

    if (data.membershipPlanId) {
      const plan = await prisma.membershipPlan.findUnique({
        where: { id: data.membershipPlanId },
      });
      if (plan) {
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + plan.durationDays);
        await prisma.membership.create({
          data: {
            memberId: member.id,
            planId: plan.id,
            startDate: new Date(),
            endDate,
            totalAmount: plan.price,
            amountPaid: plan.price,
            paymentStatus: "PENDING",
            status: "ACTIVE",
            createdBy: req.user?.userId || null,
          },
        });
        await prisma.member.update({
          where: { id: member.id },
          data: { expiryDate: endDate },
        });
      }
    }

    res.status(201).json({ success: true, data: member });
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const member = await prisma.member.findFirst({
      where: { id, deletedAt: null },
      include: {
        memberships: {
          where: { deletedAt: null },
          orderBy: { startDate: "desc" },
          include: { plan: true, payments: true },
        },
        attendances: {
          take: 50,
          orderBy: { checkIn: "desc" },
        },
        bodyStats: {
          orderBy: { recordedAt: "desc" },
          take: 20,
        },
        dietPlans: {
          where: { deletedAt: null, isActive: true },
          take: 5,
          orderBy: { createdAt: "desc" },
        },
        workoutPlans: {
          where: { deletedAt: null, isActive: true },
          include: {
            exercises: {
              include: { exercise: true },
              orderBy: { order: "asc" },
            },
          },
          take: 5,
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: { attendances: true, membershipPayments: true, trainerSessions: true },
        },
      },
    });

    if (!member) throw new AppError("Member not found", 404);

    const allPayments = member.memberships.flatMap((m) => m.payments);
    const totalPaid = allPayments.reduce((sum: number, p: { amount: number }) => sum + p.amount, 0) || 0;

    res.json({
      success: true,
      data: {
        ...member,
        totalPaid,
      },
    });
  });

  public update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = updateMemberSchema.parse(req.body);
    const existing = await prisma.member.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Member not found", 404);

    const height = data.height ?? existing.height;
    const weight = data.weight ?? existing.weight;
    const bmi = height && weight
      ? parseFloat((weight / ((height / 100) * (height / 100))).toFixed(1))
      : null;

    const member = await prisma.member.update({
      where: { id },
      data: {
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.email !== undefined && { email: data.email }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.dateOfBirth !== undefined && { dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null }),
        ...(data.gender !== undefined && { gender: data.gender }),
        ...(data.address !== undefined && { address: data.address }),
        ...(data.city !== undefined && { city: data.city }),
        ...(data.state !== undefined && { state: data.state }),
        ...(data.zipCode !== undefined && { zipCode: data.zipCode }),
        ...(data.avatar !== undefined && { avatar: data.avatar }),
        ...(data.barcode !== undefined && { barcode: data.barcode }),
        ...(data.emergencyName !== undefined && { emergencyName: data.emergencyName }),
        ...(data.emergencyPhone !== undefined && { emergencyPhone: data.emergencyPhone }),
        ...(data.emergencyRelation !== undefined && { emergencyRelation: data.emergencyRelation }),
        ...(data.healthNotes !== undefined && { healthNotes: data.healthNotes }),
        ...(data.photoConsent !== undefined && { photoConsent: data.photoConsent }),
        ...(data.idType !== undefined && { idType: data.idType }),
        ...(data.idNumber !== undefined && { idNumber: data.idNumber }),
        ...(data.occupation !== undefined && { occupation: data.occupation }),
        ...(data.referralSource !== undefined && { referralSource: data.referralSource }),
        ...(data.height !== undefined && { height: data.height }),
        ...(data.weight !== undefined && { weight: data.weight }),
        ...(data.bodyFat !== undefined && { bodyFat: data.bodyFat }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.joinDate !== undefined && { joinDate: data.joinDate ? new Date(data.joinDate) : new Date() }),
        ...(data.expiryDate !== undefined && { expiryDate: data.expiryDate ? new Date(data.expiryDate) : null }),
        ...(data.notes !== undefined && { notes: data.notes }),
        bmi,
      },
    });

    res.json({ success: true, data: member });
  });

  public delete = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.member.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Member not found", 404);

    await prisma.member.update({
      where: { id },
      data: { deletedAt: new Date(), status: "INACTIVE" },
    });
    await prisma.membership.updateMany({
      where: { memberId: id, deletedAt: null },
      data: { deletedAt: new Date(), status: "CANCELLED" },
    });

    res.json({ success: true, message: "Member deleted successfully" });
  });

  public search = asyncHandler(async (req: Request, res: Response) => {
    const q = (req.query.q as string) || "";
    if (q.length < 1) {
      res.json({ success: true, data: [] });
      return;
    }
    const members = await prisma.member.findMany({
      where: {
        deletedAt: null,
        OR: [
          { firstName: { contains: q } },
          { lastName: { contains: q } },
          { email: { contains: q } },
          { phone: { contains: q } },
          { memberId: { contains: q } },
        ],
      },
      select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true },
      take: 10,
    });
    res.json({ success: true, data: members });
  });

  public addBodyStat = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = createBodyStatSchema.parse(req.body);
    const member = await prisma.member.findFirst({ where: { id, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);

    const height = data.height ?? member.height;
    const weight = data.weight ?? member.weight;
    const bmi = height && weight
      ? parseFloat((weight / ((height / 100) * (height / 100))).toFixed(1))
      : null;

    const stat = await prisma.memberBodyStat.create({
      data: {
        memberId: id,
        height: data.height || null,
        weight: data.weight || null,
        bodyFat: data.bodyFat || null,
        bmi,
        notes: data.notes || null,
        recordedAt: data.recordedAt ? new Date(data.recordedAt) : new Date(),
      },
    });

    await prisma.member.update({
      where: { id },
      data: {
        height: data.height ?? undefined,
        weight: data.weight ?? undefined,
        bmi: bmi ?? undefined,
        bodyFat: data.bodyFat ?? undefined,
      },
    });

    res.status(201).json({ success: true, data: stat });
  });

  public getBodyStats = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const stats = await prisma.memberBodyStat.findMany({
      where: { memberId: id },
      orderBy: { recordedAt: "desc" },
      take: 50,
    });
    res.json({ success: true, data: stats });
  });

  public deleteBodyStat = asyncHandler(async (req: Request, res: Response) => {
    const { statId } = req.params;
    const stat = await prisma.memberBodyStat.findUnique({ where: { id: statId } });
    if (!stat) throw new AppError("Body stat record not found", 404);
    await prisma.memberBodyStat.delete({ where: { id: statId } });
    res.json({ success: true, message: "Body stat deleted" });
  });
}

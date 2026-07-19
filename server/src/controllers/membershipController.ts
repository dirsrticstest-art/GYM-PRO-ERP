import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import {
  createPlanSchema,
  updatePlanSchema,
  createMembershipSchema,
  updateMembershipSchema,
  renewMembershipSchema,
  freezeMembershipSchema,
  createCouponSchema,
  updateCouponSchema,
} from "../validators/membershipValidator";

export class MembershipController {
  // ─── PLANS ─────────────────────────────────────

  public listPlans = asyncHandler(async (req: Request, res: Response) => {
    const { includeInactive } = req.query;
    const where: any = { deletedAt: null };
    if (includeInactive !== "true") where.isActive = true;
    const plans = await prisma.membershipPlan.findMany({
      where,
      orderBy: { price: "asc" },
      include: { _count: { select: { memberships: { where: { status: "ACTIVE", deletedAt: null } } } } },
    });
    const formatted = plans.map((p) => ({
      id: p.id, name: p.name, description: p.description, durationDays: p.durationDays,
      price: p.price, discountPrice: p.discountPrice, maxMembers: p.maxMembers,
      isActive: p.isActive, features: p.features, activeMembers: p._count.memberships,
      createdAt: p.createdAt, updatedAt: p.updatedAt,
    }));
    res.json({ success: true, data: formatted });
  });

  public getPlan = asyncHandler(async (req: Request, res: Response) => {
    const plan = await prisma.membershipPlan.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { _count: { select: { memberships: { where: { deletedAt: null } } } } },
    });
    if (!plan) throw new AppError("Plan not found", 404);
    res.json({ success: true, data: plan });
  });

  public createPlan = asyncHandler(async (req: Request, res: Response) => {
    const data = createPlanSchema.parse(req.body);
    const plan = await prisma.membershipPlan.create({ data });
    res.status(201).json({ success: true, data: plan });
  });

  public updatePlan = asyncHandler(async (req: Request, res: Response) => {
    const data = updatePlanSchema.parse(req.body);
    const existing = await prisma.membershipPlan.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Plan not found", 404);
    const plan = await prisma.membershipPlan.update({ where: { id: req.params.id }, data });
    res.json({ success: true, data: plan });
  });

  public archivePlan = asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.membershipPlan.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Plan not found", 404);
    const active = await prisma.membership.count({ where: { planId: req.params.id, status: "ACTIVE", deletedAt: null } });
    if (active > 0) throw new AppError("Cannot archive plan with active memberships", 400);
    await prisma.membershipPlan.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Plan archived" });
  });

  // ─── MEMBERSHIPS ────────────────────────────────

  public list = asyncHandler(async (req: Request, res: Response) => {
    const { search, status, planId, dateFrom, dateTo, page = "1", limit = "20" } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const where: any = { deletedAt: null };
    if (status && status !== "ALL") where.status = status;
    if (planId) where.planId = planId;
    if (dateFrom || dateTo) {
      where.startDate = {};
      if (dateFrom) (where.startDate as any).gte = new Date(dateFrom as string);
      if (dateTo) (where.startDate as any).lte = new Date(dateTo as string);
    }
    if (search) {
      where.member = {
        OR: [
          { firstName: { contains: search as string } },
          { lastName: { contains: search as string } },
          { email: { contains: search as string } },
          { phone: { contains: search as string } },
        ],
      };
    }
    const [memberships, total] = await Promise.all([
      prisma.membership.findMany({
        where,
        skip,
        take: Number(limit),
        orderBy: { createdAt: "desc" },
        include: {
          member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true } },
          plan: { select: { id: true, name: true, durationDays: true, price: true } },
          payments: { take: 1, orderBy: { paidAt: "desc" }, select: { amount: true, paidAt: true, status: true } },
        },
      }),
      prisma.membership.count({ where }),
    ]);
    const now = new Date();
    const enriched = memberships.map((m) => {
      const end = new Date(m.endDate);
      const remainingMs = end.getTime() - now.getTime();
      const remainingDays = Math.ceil(remainingMs / 86400000);
      return { ...m, remainingDays: remainingDays > 0 ? remainingDays : 0, isExpired: remainingDays <= 0 };
    });
    res.json({
      success: true,
      data: enriched,
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) },
    });
  });

  public getById = asyncHandler(async (req: Request, res: Response) => {
    const membership = await prisma.membership.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: {
        member: { select: { id: true, memberId: true, firstName: true, lastName: true, email: true, phone: true, avatar: true, status: true } },
        plan: true,
        payments: { orderBy: { paidAt: "desc" } },
        previousMembership: { include: { plan: { select: { name: true } } } },
      },
    });
    if (!membership) throw new AppError("Membership not found", 404);
    const end = new Date(membership.endDate);
    const remainingMs = end.getTime() - Date.now();
    const remainingDays = Math.ceil(remainingMs / 86400000);
    res.json({ success: true, data: { ...membership, remainingDays: remainingDays > 0 ? remainingDays : 0 } });
  });

  public create = asyncHandler(async (req: Request, res: Response) => {
    const data = createMembershipSchema.parse(req.body);
    const member = await prisma.member.findFirst({ where: { id: data.memberId, deletedAt: null } });
    if (!member) throw new AppError("Member not found", 404);
    const plan = await prisma.membershipPlan.findFirst({ where: { id: data.planId, deletedAt: null } });
    if (!plan) throw new AppError("Plan not found", 404);
    if (!plan.isActive) throw new AppError("Plan is not active", 400);
    if (plan.maxMembers) {
      const count = await prisma.membership.count({ where: { planId: plan.id, status: "ACTIVE", deletedAt: null } });
      if (count >= plan.maxMembers) throw new AppError("Plan has reached maximum members", 400);
    }
    const start = data.startDate ? new Date(data.startDate) : new Date();
    const end = data.endDate ? new Date(data.endDate) : new Date(start.getTime() + plan.durationDays * 86400000);
    const totalAmount = data.totalAmount ?? plan.price;
    const couponCode = data.couponCode || null;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: couponCode } });
      if (!coupon || !coupon.isActive) throw new AppError("Invalid or inactive coupon", 400);
      if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError("Coupon has expired", 400);
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new AppError("Coupon usage limit reached", 400);
      await prisma.coupon.update({ where: { code: couponCode }, data: { usedCount: { increment: 1 } } });
    }
    const membership = await prisma.membership.create({
      data: {
        memberId: data.memberId,
        planId: data.planId,
        startDate: start,
        endDate: end,
        amountPaid: data.amountPaid,
        discount: data.discount,
        tax: data.tax,
        totalAmount,
        couponCode,
        couponDiscount: data.discount,
        paymentStatus: data.paymentStatus,
        notes: data.notes,
        createdBy: req.user?.userId,
      },
    });
    if (data.amountPaid > 0) {
      await prisma.membershipPayment.create({
        data: {
          membershipId: membership.id,
          memberId: data.memberId,
          amount: data.amountPaid,
          method: data.paymentMethod || "CASH",
          status: "COMPLETED",
          createdBy: req.user?.userId,
        },
      });
    }
    await prisma.member.update({ where: { id: data.memberId }, data: { expiryDate: end } });
    res.status(201).json({ success: true, data: membership });
  });

  public update = asyncHandler(async (req: Request, res: Response) => {
    const data = updateMembershipSchema.parse(req.body);
    const existing = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Membership not found", 404);
    const membership = await prisma.membership.update({ where: { id: req.params.id }, data });
    res.json({ success: true, data: membership });
  });

  public delete = asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Membership not found", 404);
    await prisma.membership.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), status: "CANCELLED" } });
    await prisma.membershipPayment.updateMany({ where: { membershipId: req.params.id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Membership deleted" });
  });

  // ─── ACTIONS ─────────────────────────────────────

  public renew = asyncHandler(async (req: Request, res: Response) => {
    const data = renewMembershipSchema.parse(req.body);
    const existing = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Membership not found", 404);
    const plan = await prisma.membershipPlan.findFirst({ where: { id: data.planId, deletedAt: null } });
    if (!plan) throw new AppError("Plan not found", 404);
    const start = data.startDate ? new Date(data.startDate) : new Date();
    const end = new Date(start.getTime() + plan.durationDays * 86400000);
    await prisma.membership.update({ where: { id: req.params.id }, data: { status: "EXPIRED" } });
    const membership = await prisma.membership.create({
      data: {
        memberId: existing.memberId,
        planId: data.planId,
        startDate: start,
        endDate: end,
        amountPaid: data.amountPaid,
        discount: data.discount,
        totalAmount: data.totalAmount,
        couponCode: data.couponCode || null,
        paymentStatus: data.amountPaid > 0 ? "PAID" : "PENDING",
        notes: data.notes || `Renewed from ${existing.id}`,
        createdBy: req.user?.userId,
      },
    });
    if (data.amountPaid > 0) {
      await prisma.membershipPayment.create({
        data: { membershipId: membership.id, memberId: existing.memberId, amount: data.amountPaid, method: data.paymentMethod, status: "COMPLETED", createdBy: req.user?.userId },
      });
    }
    await prisma.member.update({ where: { id: existing.memberId }, data: { expiryDate: end, status: "ACTIVE" } });
    res.status(201).json({ success: true, data: membership, message: "Membership renewed" });
  });

  public freeze = asyncHandler(async (req: Request, res: Response) => {
    const data = freezeMembershipSchema.parse(req.body);
    const membership = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null, status: "ACTIVE" } });
    if (!membership) throw new AppError("Active membership not found", 404);
    const frozenAt = new Date();
    const frozenUntil = new Date(frozenAt.getTime() + data.frozenDays * 86400000);
    const newEndDate = new Date(membership.endDate.getTime() + data.frozenDays * 86400000);
    await prisma.membership.update({
      where: { id: req.params.id },
      data: { status: "FROZEN", frozenAt, frozenUntil, endDate: newEndDate, notes: data.reason ? `${membership.notes || ""}\nFrozen: ${data.reason}`.trim() : membership.notes },
    });
    res.json({ success: true, message: `Membership frozen for ${data.frozenDays} days` });
  });

  public unfreeze = asyncHandler(async (req: Request, res: Response) => {
    const membership = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null, status: "FROZEN" } });
    if (!membership) throw new AppError("Frozen membership not found", 404);
    const now = new Date();
    const frozenUntil = membership.frozenUntil ? new Date(membership.frozenUntil) : now;
    if (frozenUntil > now) {
      const remainingFreeze = frozenUntil.getTime() - now.getTime();
      const newEnd = new Date(membership.endDate.getTime() - remainingFreeze);
      await prisma.membership.update({ where: { id: req.params.id }, data: { status: "ACTIVE", frozenAt: null, frozenUntil: null, endDate: newEnd } });
    } else {
      await prisma.membership.update({ where: { id: req.params.id }, data: { status: "ACTIVE", frozenAt: null, frozenUntil: null } });
    }
    await prisma.member.update({ where: { id: membership.memberId }, data: { status: "ACTIVE" } });
    res.json({ success: true, message: "Membership unfrozen" });
  });

  public cancel = asyncHandler(async (req: Request, res: Response) => {
    const { reason } = req.body || {};
    const membership = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null, status: { in: ["ACTIVE", "FROZEN"] } } });
    if (!membership) throw new AppError("Active or frozen membership not found", 404);
    await prisma.membership.update({
      where: { id: req.params.id },
      data: { status: "CANCELLED", notes: reason ? `${membership.notes || ""}\nCancelled: ${reason}`.trim() : membership.notes },
    });
    const activeCount = await prisma.membership.count({ where: { memberId: membership.memberId, status: "ACTIVE", deletedAt: null, id: { not: req.params.id } } });
    if (activeCount === 0) {
      await prisma.member.update({ where: { id: membership.memberId }, data: { status: "INACTIVE", expiryDate: null } });
    }
    res.json({ success: true, message: "Membership cancelled" });
  });

  public upgrade = asyncHandler(async (req: Request, res: Response) => {
    const { newPlanId, amountPaid = 0, paymentMethod = "CASH", notes: upgradeNotes } = req.body;
    if (!newPlanId) throw new AppError("New plan ID is required", 400);
    const membership = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null, status: "ACTIVE" } });
    if (!membership) throw new AppError("Active membership not found", 404);
    const newPlan = await prisma.membershipPlan.findFirst({ where: { id: newPlanId, deletedAt: null } });
    if (!newPlan) throw new AppError("New plan not found", 404);
    const oldPlan = await prisma.membershipPlan.findUnique({ where: { id: membership.planId } });
    if (oldPlan && newPlan.price <= oldPlan.price) throw new AppError("New plan must have higher price for upgrade", 400);
    const now = new Date();
    const remaining = Math.max(0, Math.ceil((membership.endDate.getTime() - now.getTime()) / 86400000));
    const newEnd = new Date(now.getTime() + remaining * 86400000 + newPlan.durationDays * 86400000);
    await prisma.membership.update({ where: { id: req.params.id }, data: { status: "UPGRADED" } });
    const newMembership = await prisma.membership.create({
      data: {
        memberId: membership.memberId, planId: newPlanId,
        startDate: now, endDate: newEnd,
        amountPaid, totalAmount: newPlan.price,
        paymentStatus: amountPaid > 0 ? "PAID" : "PENDING",
        previousMembershipId: req.params.id,
        notes: upgradeNotes || `Upgraded from ${oldPlan?.name || "previous plan"}`,
        createdBy: req.user?.userId,
      },
    });
    if (amountPaid > 0) {
      await prisma.membershipPayment.create({
        data: { membershipId: newMembership.id, memberId: membership.memberId, amount: amountPaid, method: paymentMethod, status: "COMPLETED", createdBy: req.user?.userId },
      });
    }
    await prisma.member.update({ where: { id: membership.memberId }, data: { expiryDate: newEnd } });
    res.status(201).json({ success: true, data: newMembership, message: "Membership upgraded" });
  });

  public downgrade = asyncHandler(async (req: Request, res: Response) => {
    const { newPlanId, notes: downgradeNotes } = req.body;
    if (!newPlanId) throw new AppError("New plan ID is required", 400);
    const membership = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null, status: "ACTIVE" } });
    if (!membership) throw new AppError("Active membership not found", 404);
    const newPlan = await prisma.membershipPlan.findFirst({ where: { id: newPlanId, deletedAt: null } });
    if (!newPlan) throw new AppError("New plan not found", 404);
    const now = new Date();
    const newEnd = new Date(now.getTime() + newPlan.durationDays * 86400000);
    await prisma.membership.update({ where: { id: req.params.id }, data: { status: "DOWNGRADED" } });
    const newMembership = await prisma.membership.create({
      data: {
        memberId: membership.memberId, planId: newPlanId,
        startDate: now, endDate: newEnd,
        amountPaid: 0, totalAmount: newPlan.price,
        paymentStatus: "PENDING",
        previousMembershipId: req.params.id,
        notes: downgradeNotes || "Downgraded",
        createdBy: req.user?.userId,
      },
    });
    await prisma.member.update({ where: { id: membership.memberId }, data: { expiryDate: newEnd } });
    res.status(201).json({ success: true, data: newMembership, message: "Membership downgraded" });
  });

  // ─── PAYMENTS ────────────────────────────────────

  public listPayments = asyncHandler(async (req: Request, res: Response) => {
    const where: any = { deletedAt: null };
    if (req.params.id) where.membershipId = req.params.id;
    const payments = await prisma.membershipPayment.findMany({
      where, orderBy: { paidAt: "desc" }, take: 100,
      include: { membership: { select: { id: true, plan: { select: { name: true } } } } },
    });
    res.json({ success: true, data: payments });
  });

  public addPayment = asyncHandler(async (req: Request, res: Response) => {
    const { amount, method = "CASH", reference, notes } = req.body;
    if (!amount || amount <= 0) throw new AppError("Valid amount is required", 400);
    const membership = await prisma.membership.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!membership) throw new AppError("Membership not found", 404);
    const payment = await prisma.membershipPayment.create({
      data: { membershipId: req.params.id, memberId: membership.memberId, amount, method, reference, notes, status: "COMPLETED", createdBy: req.user?.userId },
    });
    const totalPaid = (await prisma.membershipPayment.aggregate({ where: { membershipId: req.params.id, deletedAt: null }, _sum: { amount: true } }))._sum.amount || 0;
    await prisma.membership.update({ where: { id: req.params.id }, data: { amountPaid: totalPaid, paymentStatus: totalPaid >= membership.totalAmount ? "PAID" : "PARTIAL" } });
    res.status(201).json({ success: true, data: payment });
  });

  // ─── COUPONS ─────────────────────────────────────

  public listCoupons = asyncHandler(async (_req: Request, res: Response) => {
    const coupons = await prisma.coupon.findMany({ where: { deletedAt: null }, orderBy: { createdAt: "desc" } });
    res.json({ success: true, data: coupons });
  });

  public createCoupon = asyncHandler(async (req: Request, res: Response) => {
    const data = createCouponSchema.parse(req.body);
    const existing = await prisma.coupon.findUnique({ where: { code: data.code } });
    if (existing) throw new AppError("Coupon code already exists", 400);
    const coupon = await prisma.coupon.create({
      data: { ...data, startsAt: data.startsAt ? new Date(data.startsAt) : new Date(), expiresAt: data.expiresAt ? new Date(data.expiresAt) : null },
    });
    res.status(201).json({ success: true, data: coupon });
  });

  public updateCoupon = asyncHandler(async (req: Request, res: Response) => {
    const data = updateCouponSchema.parse(req.body);
    const existing = await prisma.coupon.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Coupon not found", 404);
    const coupon = await prisma.coupon.update({ where: { id: req.params.id }, data });
    res.json({ success: true, data: coupon });
  });

  public deleteCoupon = asyncHandler(async (req: Request, res: Response) => {
    const existing = await prisma.coupon.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!existing) throw new AppError("Coupon not found", 404);
    await prisma.coupon.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Coupon deleted" });
  });

  public validateCoupon = asyncHandler(async (req: Request, res: Response) => {
    const { code, amount } = req.query;
    if (!code) throw new AppError("Coupon code is required", 400);
    const coupon = await prisma.coupon.findUnique({ where: { code: code as string } });
    if (!coupon || !coupon.isActive) throw new AppError("Invalid or inactive coupon", 400);
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError("Coupon has expired", 400);
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new AppError("Coupon usage limit reached", 400);
    if (amount && Number(amount) < coupon.minPurchase) throw new AppError(`Minimum purchase of $${coupon.minPurchase} required`, 400);
    let discount = coupon.type === "PERCENTAGE" ? (Number(amount || 0) * coupon.value) / 100 : coupon.value;
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
    res.json({ success: true, data: { ...coupon, calculatedDiscount: discount } });
  });
}

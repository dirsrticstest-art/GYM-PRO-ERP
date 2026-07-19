import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { logger } from "../config/logger";

export class DashboardController {
  public getSummary = asyncHandler(async (_req: Request, res: Response) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const yearStart = new Date(today.getFullYear(), 0, 1);

    const [
      totalMembers,
      activeMembers,
      newMembersToday,
      newMembersMonth,
      totalSales,
      todaySales,
      monthSales,
      totalProducts,
      lowStockProducts,
      totalAttendance,
      todayAttendance,
      totalRevenue,
      monthRevenue,
      totalExpenses,
      monthExpenses,
    ] = await Promise.all([
      prisma.member.count(),
      prisma.member.count({ where: { status: "ACTIVE" } }),
      prisma.member.count({ where: { joinDate: { gte: today } } }),
      prisma.member.count({ where: { joinDate: { gte: monthStart } } }),
      prisma.sale.count(),
      prisma.sale.count({ where: { createdAt: { gte: today }, status: "COMPLETED" } }),
      prisma.sale.count({ where: { createdAt: { gte: monthStart }, status: "COMPLETED" } }),
      prisma.product.count(),
      prisma.$queryRawUnsafe<{ count: number }[]>("SELECT COUNT(*) as count FROM Product WHERE stock <= minStock AND deletedAt IS NULL").then((r) => Number(r[0]?.count) || 0),
      prisma.attendance.count(),
      prisma.attendance.count({ where: { checkIn: { gte: today } } }),
      prisma.sale.aggregate({ _sum: { grandTotal: true }, where: { status: "COMPLETED" } }),
      prisma.sale.aggregate({ _sum: { grandTotal: true }, where: { createdAt: { gte: monthStart }, status: "COMPLETED" } }),
      prisma.expense.aggregate({ _sum: { amount: true } }),
      prisma.expense.aggregate({ _sum: { amount: true }, where: { expenseDate: { gte: monthStart } } }),
    ]);

    const totalSalesRevenue = totalRevenue._sum.grandTotal || 0;
    const totalExpensesSum = totalExpenses._sum.amount || 0;

    const membersByStatus = await prisma.member.groupBy({
      by: ["status"],
      _count: true,
    });

    const productCategories = await prisma.product.groupBy({
      by: ["categoryId"],
      _count: true,
    });

    const categoryNames = await prisma.productCategory.findMany({
      select: { id: true, name: true },
    });
    const catMap = Object.fromEntries(categoryNames.map((c) => [c.id, c.name]));

    res.json({
      success: true,
      data: {
        members: {
          total: totalMembers,
          active: activeMembers,
          newToday: newMembersToday,
          newThisMonth: newMembersMonth,
          byStatus: membersByStatus.map((s) => ({ status: s.status, count: s._count })),
        },
        revenue: {
          total: totalSalesRevenue,
          totalExpenses: totalExpensesSum,
          netProfit: totalSalesRevenue - totalExpensesSum,
          thisMonth: monthRevenue._sum.grandTotal || 0,
          monthExpenses: monthExpenses._sum.amount || 0,
        },
        sales: {
          total: totalSales,
          today: todaySales,
          thisMonth: monthSales,
        },
        products: {
          total: totalProducts,
          lowStock: lowStockProducts,
          byCategory: productCategories.map((c) => ({
            category: catMap[c.categoryId || ""] || "Uncategorized",
            count: c._count,
          })),
        },
        attendance: {
          total: totalAttendance,
          today: todayAttendance,
        },
      },
    });
  });

  public getRevenueChart = asyncHandler(async (req: Request, res: Response) => {
    const months = parseInt(req.query.months as string) || 12;
    const data: { month: string; revenue: number; expenses: number; profit: number }[] = [];

    for (let i = months - 1; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1);

      const [monthRev, monthExp] = await Promise.all([
        prisma.sale.aggregate({
          _sum: { grandTotal: true },
          where: { createdAt: { gte: monthStart, lt: monthEnd }, status: "COMPLETED" },
        }),
        prisma.expense.aggregate({
          _sum: { amount: true },
          where: { expenseDate: { gte: monthStart, lt: monthEnd } },
        }),
      ]);

      const revenue = monthRev._sum.grandTotal || 0;
      const expenses = monthExp._sum.amount || 0;
      data.push({
        month: d.toLocaleString("default", { month: "short", year: "2-digit" }),
        revenue: Math.round(revenue * 100) / 100,
        expenses: Math.round(expenses * 100) / 100,
        profit: Math.round((revenue - expenses) * 100) / 100,
      });
    }

    res.json({ success: true, data });
  });

  public getAttendanceChart = asyncHandler(async (_req: Request, res: Response) => {
    const data: { date: string; checkIns: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const dayEnd = new Date(dayStart.getTime() + 86400000);

      const count = await prisma.attendance.count({
        where: { checkIn: { gte: dayStart, lt: dayEnd } },
      });

      data.push({
        date: d.toLocaleString("default", { weekday: "short", month: "short", day: "numeric" }),
        checkIns: count,
      });
    }

    res.json({ success: true, data });
  });

  public getRecentActivities = asyncHandler(async (_req: Request, res: Response) => {
    const [recentSales, recentAttendances, recentMembers] = await Promise.all([
      prisma.sale.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: { items: { include: { product: { select: { name: true } } }, take: 2 } },
      }),
      prisma.attendance.findMany({
        take: 5,
        orderBy: { checkIn: "desc" },
        include: { member: { select: { firstName: true, lastName: true } } },
      }),
      prisma.member.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const activities: { type: string; description: string; timestamp: string; meta?: string }[] = [];

    for (const m of recentMembers) {
      activities.push({
        type: "member_joined",
        description: `${m.firstName} ${m.lastName} joined`,
        timestamp: m.createdAt.toISOString(),
        meta: m.memberId,
      });
    }

    for (const s of recentSales) {
      const items = s.items.map((i) => i.product.name).join(", ");
      activities.push({
        type: "sale",
        description: `Sale $${s.grandTotal.toFixed(2)} — ${items}`,
        timestamp: s.createdAt.toISOString(),
        meta: s.invoiceNo,
      });
    }

    for (const a of recentAttendances) {
      activities.push({
        type: "check_in",
        description: `${a.member.firstName} ${a.member.lastName} checked in`,
        timestamp: a.checkIn.toISOString(),
      });
    }

    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    activities.splice(10);

    res.json({ success: true, data: activities });
  });

  public getTopProducts = asyncHandler(async (_req: Request, res: Response) => {
    const saleItems = await prisma.saleItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true, total: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    const productIds = saleItems.map((s) => s.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: { id: true, name: true, sku: true },
    });

    const productMap = Object.fromEntries(products.map((p) => [p.id, p]));

    const data = saleItems.map((s) => ({
      productId: s.productId,
      name: productMap[s.productId]?.name || "Unknown",
      sku: productMap[s.productId]?.sku || "",
      sold: s._sum.quantity || 0,
      revenue: Math.round((s._sum.total || 0) * 100) / 100,
    }));

    res.json({ success: true, data });
  });

  public getUpcomingRenewals = asyncHandler(async (_req: Request, res: Response) => {
    const now = new Date();
    const thirtyDays = new Date(now.getTime() + 30 * 86400000);

    const renewals = await prisma.membership.findMany({
      where: {
        status: "ACTIVE",
        endDate: { gte: now, lte: thirtyDays },
      },
      include: {
        member: { select: { firstName: true, lastName: true } },
        plan: { select: { name: true, price: true } },
      },
      orderBy: { endDate: "asc" },
      take: 5,
    });

    const data = renewals.map((r) => ({
      id: r.id,
      memberName: `${r.member.firstName} ${r.member.lastName}`,
      plan: r.plan.name,
      amount: r.plan.price,
      endDate: r.endDate.toISOString(),
      daysLeft: Math.ceil((r.endDate.getTime() - now.getTime()) / 86400000),
    }));

    res.json({ success: true, data });
  });

  public getInventoryAlerts = asyncHandler(async (_req: Request, res: Response) => {
    const allProducts = await prisma.product.findMany({
      select: { id: true, name: true, sku: true, stock: true, minStock: true },
      orderBy: { stock: "asc" },
    });
    const lowStock = allProducts
      .filter((p) => p.stock <= p.minStock)
      .slice(0, 5);

    res.json({ success: true, data: lowStock });
  });
}

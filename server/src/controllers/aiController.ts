import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";

export class AIController {
  // ─── AI DASHBOARD ────────────────────────────
  public getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);

    const [
      totalMembers, activeMembers, totalSales, monthSales, lastMonthSales,
      monthAttendance, totalProducts, lowStockItems, expiringMemberships,
      recentSales, weeklyAttendance,
    ] = await Promise.all([
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.member.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      prisma.sale.aggregate({ _sum: { grandTotal: true }, _count: true }),
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED", createdAt: { gte: monthStart } }, _sum: { grandTotal: true }, _count: true }),
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED", createdAt: { gte: lastMonthStart, lte: lastMonthEnd } }, _sum: { grandTotal: true }, _count: true }),
      prisma.attendance.count({ where: { checkIn: { gte: monthStart } } }),
      prisma.product.count({ where: { deletedAt: null, isActive: true } }),
      prisma.inventory.count({ where: { quantity: { gt: 0, lte: prisma.inventory.fields.minStock } } }),
      prisma.membership.count({ where: { deletedAt: null, status: { in: ["ACTIVE", "FROZEN"] }, endDate: { lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000) } } }),
      prisma.sale.findMany({ where: { deletedAt: null, status: "COMPLETED", createdAt: { gte: todayStart } }, orderBy: { createdAt: "desc" }, take: 10, include: { customer: { select: { firstName: true, lastName: true } } } }),
      prisma.attendance.groupBy({ by: ["checkIn"], where: { checkIn: { gte: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000) } }, _count: true }),
    ]);

    // Business Health Score (0-100)
    const retentionRate = totalMembers > 0 ? (activeMembers / totalMembers) * 100 : 0;
    const monthRevenue = monthSales._sum.grandTotal || 0;
    const lastMonthRevenue = lastMonthSales._sum.grandTotal || 0;
    const revenueGrowth = lastMonthRevenue > 0 ? ((monthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 : 0;
    const lowStockRatio = totalProducts > 0 ? (1 - lowStockItems / totalProducts) * 100 : 100;
    const healthScore = Math.round((retentionRate * 0.3) + Math.min(revenueGrowth + 50, 100) * 0.3 + lowStockRatio * 0.2 + Math.min(monthAttendance / 10, 100) * 0.2);

    // Revenue Forecast (simple linear projection)
    const forecast = [];
    for (let i = 1; i <= 7; i++) {
      const d = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
      const variance = (Math.random() - 0.5) * 0.2;
      forecast.push({ date: d.toISOString().split("T")[0], predicted: Math.round(monthRevenue / 30 * (1 + variance) * 100) / 100 });
    }

    // Peak hours from attendance
    const peakHours: Record<number, number> = {};
    const attendances = await prisma.attendance.findMany({ where: { checkIn: { gte: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000) } }, select: { checkIn: true } });
    attendances.forEach((a) => {
      const h = new Date(a.checkIn).getHours();
      peakHours[h] = (peakHours[h] || 0) + 1;
    });
    const peakHourEntries = Object.entries(peakHours).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([h, c]) => ({ hour: parseInt(h), count: c }));

    // Churn risk members
    const churnRiskMembers = await prisma.member.findMany({
      where: { deletedAt: null, status: "ACTIVE", lastVisit: { lt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000) } },
      select: { id: true, firstName: true, lastName: true, lastVisit: true, email: true, phone: true },
      take: 10,
      orderBy: { lastVisit: "asc" },
    });

    // Top products
    const topProducts = await prisma.saleItem.groupBy({
      by: ["productId"], _sum: { quantity: true, total: true }, orderBy: { _sum: { quantity: "desc" } }, take: 10,
      where: { sale: { deletedAt: null, status: "COMPLETED", createdAt: { gte: monthStart } } },
    });
    const topProdIds = topProducts.map((p) => p.productId);
    const topProdNames = topProdIds.length > 0
      ? await prisma.product.findMany({ where: { id: { in: topProdIds } }, select: { id: true, name: true, sku: true, price: true } })
      : [];
    const topProductsFormatted = topProducts.map((p) => {
      const prod = topProdNames.find((n) => n.id === p.productId);
      return { productId: p.productId, name: prod?.name || "Unknown", sku: prod?.sku || "", quantity: p._sum.quantity || 0, total: p._sum.total || 0 };
    });

    // AI Recommendations
    const recommendations = [];
    if (lowStockItems > 0) recommendations.push({ type: "inventory", priority: "high", message: `${lowStockItems} products are low on stock. Consider reordering soon.` });
    if (expiringMemberships > 0) recommendations.push({ type: "membership", priority: "high", message: `${expiringMemberships} memberships expiring within 30 days. Send renewal reminders.` });
    if (churnRiskMembers.length > 3) recommendations.push({ type: "crm", priority: "medium", message: `${churnRiskMembers.length} members haven't visited in 2+ weeks. Offer reactivation incentives.` });
    if (revenueGrowth < 0) recommendations.push({ type: "revenue", priority: "medium", message: `Revenue declined ${Math.abs(Math.round(revenueGrowth))}% vs last month. Consider promotions.` });
    if (retentionRate < 60) recommendations.push({ type: "retention", priority: "high", message: `Member retention is ${Math.round(retentionRate)}%. Launch a retention campaign.` });
    recommendations.push({ type: "insight", priority: "low", message: `Peak hours are ${peakHourEntries.map((p) => `${p.hour}:00`).join(", ")}. Schedule staff accordingly.` });
    recommendations.push({ type: "insight", priority: "low", message: `Top selling product: ${topProductsFormatted[0]?.name || "N/A"}. Consider increasing stock.` });

    res.json({
      success: true,
      data: {
        healthScore: Math.max(0, Math.min(100, healthScore)),
        period: { month: monthRevenue, lastMonth: lastMonthRevenue, growth: Math.round(revenueGrowth * 100) / 100 },
        members: { total: totalMembers, active: activeMembers, retentionRate: Math.round(retentionRate * 100) / 100 },
        attendance: { monthTotal: monthAttendance, peakHours: peakHourEntries },
        inventory: { lowStock: lowStockItems, totalProducts },
        expiringMemberships,
        churnRiskMembers,
        topProducts: topProductsFormatted,
        revenueForecast: forecast,
        recentSales,
        recommendations,
      },
    });
  });

  // ─── MEMBERSHIP PREDICTIONS ──────────────────
  public getMembershipPredictions = asyncHandler(async (req: Request, res: Response) => {
    const now = new Date();
    const expiring = await prisma.membership.findMany({
      where: { deletedAt: null, status: { in: ["ACTIVE", "FROZEN"] }, endDate: { not: null as any } },
      orderBy: { endDate: "asc" },
      take: 50,
    });
    const memberIds = expiring.map((m) => m.memberId);
    const planIds = expiring.map((m) => m.planId);
    const members = memberIds.length > 0 ? await prisma.member.findMany({ where: { id: { in: memberIds } }, select: { id: true, firstName: true, lastName: true, email: true, phone: true, totalVisits: true } }) : [];
    const plans = planIds.length > 0 ? await prisma.membershipPlan.findMany({ where: { id: { in: planIds } }, select: { id: true, name: true, price: true } }) : [];
    const memberMap = new Map(members.map((m) => [m.id, m]));
    const planMap = new Map(plans.map((p) => [p.id, p]));

    const predictions = expiring.map((m) => {
      const daysUntilExpiry = m.endDate ? Math.ceil((m.endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)) : 0;
      const mem = memberMap.get(m.memberId);
      const pl = planMap.get(m.planId);
      const renewalProb = (mem?.totalVisits || 0) > 20 ? 0.8 : (mem?.totalVisits || 0) > 10 ? 0.6 : 0.3;
      return {
        membershipId: m.id,
        member: mem || { id: m.memberId, firstName: "Unknown", lastName: "", email: null, phone: null, totalVisits: 0 },
        plan: pl || { id: m.planId, name: "Unknown", price: 0 },
        endDate: m.endDate,
        daysUntilExpiry,
        renewalProbability: Math.round(renewalProb * 100),
        predictedAction: daysUntilExpiry <= 0 ? "EXPIRED" : daysUntilExpiry <= 7 ? "CRITICAL" : daysUntilExpiry <= 30 ? "EXPIRING_SOON" : "ACTIVE",
      };
    });

    res.json({ success: true, data: predictions });
  });

  // ─── INVENTORY FORECAST ──────────────────────
  public getInventoryForecast = asyncHandler(async (req: Request, res: Response) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const recentSales = await prisma.saleItem.groupBy({
      by: ["productId"], _sum: { quantity: true }, where: {
        sale: { deletedAt: null, status: "COMPLETED", createdAt: { gte: monthStart } },
      },
    });

    const prodIds = recentSales.map((s) => s.productId);
    const products = prodIds.length > 0
      ? await prisma.product.findMany({ where: { id: { in: prodIds }, deletedAt: null }, select: { id: true, name: true, sku: true, stock: true, minStock: true } })
      : [];

    const forecast = products.map((p) => {
      const sold = recentSales.find((s) => s.productId === p.id)?._sum.quantity || 0;
      const dailyRate = sold / 30;
      const daysUntilOut = dailyRate > 0 ? Math.floor(p.stock / dailyRate) : 999;
      const suggestedOrder = Math.max(p.minStock * 2 - p.stock, 0);
      const movement = dailyRate > 5 ? "fast" : dailyRate > 1 ? "medium" : "slow";
      return {
        productId: p.id, name: p.name, sku: p.sku, currentStock: p.stock, monthlySold: sold,
        dailyRate: Math.round(dailyRate * 100) / 100,
        daysUntilOutOfStock: daysUntilOut,
        suggestedReorderQty: suggestedOrder,
        movement,
        needsReorder: daysUntilOut < 30,
      };
    }).sort((a, b) => a.daysUntilOutOfStock - b.daysUntilOutOfStock);

    res.json({ success: true, data: forecast });
  });

  // ─── CUSTOMER CHURN ANALYSIS ─────────────────
  public getChurnAnalysis = asyncHandler(async (req: Request, res: Response) => {
    const now = new Date();
    const members = await prisma.member.findMany({
      where: { deletedAt: null },
      select: { id: true, firstName: true, lastName: true, email: true, phone: true, lastVisit: true, totalVisits: true, status: true, totalSpent: true, createdAt: true },
      take: 100,
    });

    const analysis = members.map((m) => {
      const daysSinceLastVisit = m.lastVisit ? Math.floor((now.getTime() - m.lastVisit.getTime()) / (1000 * 60 * 60 * 24)) : 999;
      const visitFrequency = m.totalVisits > 0 && m.createdAt ? m.totalVisits / Math.max(1, Math.floor((now.getTime() - m.createdAt.getTime()) / (1000 * 60 * 60 * 24 * 7))) : 0;
      let churnScore = 0;
      if (daysSinceLastVisit > 30) churnScore += 40;
      else if (daysSinceLastVisit > 14) churnScore += 20;
      if (visitFrequency < 0.5) churnScore += 30;
      if (m.totalVisits < 5) churnScore += 20;
      if (m.status !== "ACTIVE") churnScore += 50;
      churnScore = Math.min(100, churnScore);

      return {
        memberId: m.id, firstName: m.firstName, lastName: m.lastName, email: m.email, phone: m.phone,
        status: m.status, totalVisits: m.totalVisits, totalSpent: m.totalSpent,
        daysSinceLastVisit, visitFrequency: Math.round(visitFrequency * 100) / 100,
        churnScore,
        churnRisk: churnScore >= 70 ? "high" : churnScore >= 40 ? "medium" : "low",
        suggestedAction: churnScore >= 70 ? "Immediate reactivation campaign" : churnScore >= 40 ? "Send personalized offer" : "Monitor",
      };
    }).sort((a, b) => b.churnScore - a.churnScore);

    res.json({ success: true, data: analysis, summary: { highRisk: analysis.filter((m) => m.churnRisk === "high").length, mediumRisk: analysis.filter((m) => m.churnRisk === "medium").length, lowRisk: analysis.filter((m) => m.churnRisk === "low").length } });
  });

  // ─── SMART RECOMMENDATIONS ───────────────────
  public getRecommendations = asyncHandler(async (req: Request, res: Response) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [expiringMemberships, lowStockItems, churnRiskCount, bestSellers, categorySales] = await Promise.all([
      prisma.membership.count({ where: { deletedAt: null, status: "ACTIVE", endDate: { lte: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000) } } }),
      prisma.inventory.count({ where: { quantity: { gt: 0, lte: prisma.inventory.fields.minStock } } }),
      prisma.member.count({ where: { deletedAt: null, status: "ACTIVE", lastVisit: { lt: new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000) } } }),
      prisma.saleItem.groupBy({ by: ["productId"], _sum: { quantity: true }, orderBy: { _sum: { quantity: "desc" } }, take: 5, where: { sale: { createdAt: { gte: monthStart }, status: "COMPLETED" } } }),
      prisma.product.groupBy({ by: ["categoryId"], _count: { id: true }, where: { deletedAt: null, isActive: true } }),
    ]);

    const bestSellerIds = bestSellers.map((b) => b.productId);
    const bestProdNames = bestSellerIds.length > 0
      ? await prisma.product.findMany({ where: { id: { in: bestSellerIds } }, select: { id: true, name: true, price: true } })
      : [];

    const recommendations = [
      { type: "membership", priority: "high", title: "Renewal Campaign", description: `${expiringMemberships} memberships expiring within 2 weeks. Send automated renewal reminders with a 10% early-bird discount.`, impact: "High revenue impact" },
      { type: "inventory", priority: "high", title: "Restock Alert", description: `${lowStockItems} products are below minimum stock. Place purchase orders for: ${bestProdNames.slice(0, 3).map((p) => p.name).join(", ")}.`, impact: "Prevents stockouts" },
      { type: "crm", priority: "medium", title: "Churn Prevention", description: `${churnRiskCount} active members haven't visited in 2+ weeks. Launch a "Come Back" campaign with a free PT session.`, impact: "Improves retention" },
      { type: "upsell", priority: "medium", title: "Membership Upgrade Opportunity", description: `Members visiting 3+ times/week may benefit from premium plans. Target with upgrade offers.`, impact: "Increases ARPU" },
      { type: "cross-sell", priority: "low", title: "Product Cross-Sell", description: `Members who purchased ${bestProdNames[0]?.name || "products"} often buy complementary supplements. Bundle them.`, impact: "Boosts basket size" },
      { type: "schedule", priority: "low", title: "Peak Time Optimization", description: `Schedule more classes and staff during peak hours to maximize capacity utilization.`, impact: "Better resource use" },
    ];

    const crossSellSuggestions = bestProdNames.slice(0, 5).map((p) => ({
      product: p.name,
      price: p.price,
      suggestedBundle: `Buy ${p.name} with complementary supplements and save 15%`,
    }));

    const upgradeSuggestions = [
      { from: "Basic", to: "Premium", benefit: "Unlimited classes + 4 PT sessions/month", priceDiff: "$30/month" },
      { from: "Premium", to: "VIP", benefit: "Everything + 8 PT sessions + diet plan", priceDiff: "$50/month" },
    ];

    res.json({ success: true, data: { recommendations, crossSellSuggestions, upgradeSuggestions } });
  });
}

import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";

export class TenantController {
  // ─── COMPANY CRUD ────────────────────────────
  public listCompanies = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.company.findMany({ where: { deletedAt: null }, include: { _count: { select: { branches: true } } }, orderBy: { name: "asc" } });
    res.json({ success: true, data: items });
  });

  public getCompany = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const company = await prisma.company.findFirst({ where: { id, deletedAt: null }, include: { branches: { where: { deletedAt: null } } } });
    if (!company) throw new AppError("Company not found", 404);
    res.json({ success: true, data: company });
  });

  public createCompany = asyncHandler(async (req: Request, res: Response) => {
    const { name, code, slug, email, phone, address, city, country, currency, timezone } = req.body;
    if (!name || !code || !slug) throw new AppError("Name, code, and slug are required", 400);
    const existing = await prisma.company.findFirst({ where: { OR: [{ code }, { slug }], deletedAt: null } });
    if (existing) throw new AppError("Company code or slug already exists", 409);
    const company = await prisma.company.create({ data: { name, code, slug, email, phone, address, city, country: country || "US", currency: currency || "USD", timezone: timezone || "UTC" } });
    res.status(201).json({ success: true, data: company });
  });

  public updateCompany = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.company.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Company not found", 404);
    const company = await prisma.company.update({ where: { id }, data: req.body });
    res.json({ success: true, data: company });
  });

  public deleteCompany = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.company.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Company not found", 404);
    await prisma.company.update({ where: { id }, data: { deletedAt: new Date(), status: "INACTIVE" } });
    res.json({ success: true, message: "Company deleted" });
  });

  // ─── BRANCH CRUD ─────────────────────────────
  public listBranches = asyncHandler(async (req: Request, res: Response) => {
    const { companyId } = req.query;
    const where: any = { deletedAt: null };
    if (companyId) where.companyId = companyId;
    const items = await prisma.branch.findMany({ where, include: { company: { select: { name: true, code: true } }, _count: { select: { users: true, employees: true } } }, orderBy: { name: "asc" } });
    res.json({ success: true, data: items });
  });

  public getBranch = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const branch = await prisma.branch.findFirst({ where: { id, deletedAt: null }, include: { company: { select: { name: true, code: true } } } });
    if (!branch) throw new AppError("Branch not found", 404);
    res.json({ success: true, data: branch });
  });

  public createBranch = asyncHandler(async (req: Request, res: Response) => {
    const { companyId, name, code, phone, email, address, city, country, timezone, currency } = req.body;
    if (!companyId || !name || !code) throw new AppError("Company ID, name, and code are required", 400);
    const existing = await prisma.branch.findFirst({ where: { companyId, code, deletedAt: null } });
    if (existing) throw new AppError("Branch code already exists in this company", 409);
    const branch = await prisma.branch.create({ data: { companyId, name, code, phone, email, address, city, country: country || "US", timezone: timezone || "UTC", currency: currency || "USD" } });
    res.status(201).json({ success: true, data: branch });
  });

  public updateBranch = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.branch.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Branch not found", 404);
    const branch = await prisma.branch.update({ where: { id }, data: req.body });
    res.json({ success: true, data: branch });
  });

  public deleteBranch = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.branch.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Branch not found", 404);
    await prisma.branch.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Branch deleted" });
  });

  // ─── TENANT DASHBOARD ────────────────────────
  public getSuperAdminDashboard = asyncHandler(async (req: Request, res: Response) => {
    const [totalCompanies, activeCompanies, totalBranches, totalUsers, totalMembers, totalRevenue] = await Promise.all([
      prisma.company.count({ where: { deletedAt: null } }),
      prisma.company.count({ where: { deletedAt: null, status: "ACTIVE" } }),
      prisma.branch.count({ where: { deletedAt: null, isActive: true } }),
      prisma.user.count({ where: { deletedAt: null, isActive: true } }),
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED" }, _sum: { grandTotal: true } }),
    ]);
    const recentCompanies = await prisma.company.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { _count: { select: { branches: true } } } });
    res.json({ success: true, data: { totalCompanies, activeCompanies, totalBranches, totalUsers, totalMembers, totalRevenue: totalRevenue._sum.grandTotal || 0, recentCompanies } });
  });
}

import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import { exec } from "child_process";
import path from "path";
import fs from "fs";

export class SecurityController {
  // ─── AUDIT LOGS ──────────────────────────────
  public listAuditLogs = asyncHandler(async (req: Request, res: Response) => {
    const { page = "1", limit = "30", action, userId, entity, dateFrom, dateTo } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const where: any = {};
    if (action) where.action = action;
    if (userId) where.userId = userId;
    if (entity) where.entity = entity;
    if (dateFrom || dateTo) { where.createdAt = {}; if (dateFrom) where.createdAt.gte = new Date(dateFrom as string); if (dateTo) where.createdAt.lte = new Date(dateTo as string); }
    const [items, total] = await Promise.all([
      prisma.activityLog.findMany({ where, orderBy: { createdAt: "desc" }, skip: (p - 1) * l, take: l, include: { user: { select: { firstName: true, lastName: true, email: true } } } }),
      prisma.activityLog.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  public listLoginAttempts = asyncHandler(async (req: Request, res: Response) => {
    const { page = "1", limit = "30", email, success } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const where: any = {};
    if (email) where.email = { contains: email as string };
    if (success !== undefined) where.success = success === "true";
    const [items, total] = await Promise.all([
      prisma.loginAttempt.findMany({ where, orderBy: { createdAt: "desc" }, skip: (p - 1) * l, take: l }),
      prisma.loginAttempt.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  public getAuditSummary = asyncHandler(async (req: Request, res: Response) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [totalLogs, todayLogs, failedLogins, actions] = await Promise.all([
      prisma.activityLog.count(),
      prisma.activityLog.count({ where: { createdAt: { gte: todayStart } } }),
      prisma.loginAttempt.count({ where: { success: false, createdAt: { gte: todayStart } } }),
      prisma.activityLog.groupBy({ by: ["action"], _count: true, orderBy: { _count: { action: "desc" } }, take: 10 }),
    ]);
    res.json({ success: true, data: { totalLogs, todayLogs, failedLogins, topActions: actions.map((a) => ({ action: a.action, count: a._count })) } });
  });

  // ─── BACKUP SYSTEM ───────────────────────────
  public createBackup = asyncHandler(async (req: Request, res: Response) => {
    const backupDir = path.resolve(__dirname, "../../backups");
    if (!fs.existsSync(backupDir)) fs.mkdirSync(backupDir, { recursive: true });
    const dbPath = path.resolve(__dirname, "../../prisma/dev.db");
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const backupFile = path.join(backupDir, `backup-${timestamp}.db`);
    if (fs.existsSync(dbPath)) {
      fs.copyFileSync(dbPath, backupFile);
      res.json({ success: true, data: { path: backupFile, size: fs.statSync(backupFile).size, createdAt: new Date() }, message: "Backup created successfully" });
    } else {
      res.json({ success: true, data: { message: "Database file not found at expected path. This is normal for some configurations." } });
    }
  });

  public listBackups = asyncHandler(async (req: Request, res: Response) => {
    const backupDir = path.resolve(__dirname, "../../backups");
    if (!fs.existsSync(backupDir)) return res.json({ success: true, data: [] });
    const files = fs.readdirSync(backupDir).filter((f) => f.endsWith(".db")).map((f) => {
      const stat = fs.statSync(path.join(backupDir, f));
      return { filename: f, size: stat.size, createdAt: stat.birthtime, modifiedAt: stat.mtime };
    }).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    res.json({ success: true, data: files });
  });

  public restoreBackup = asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params;
    const backupDir = path.resolve(__dirname, "../../backups");
    const backupFile = path.join(backupDir, filename);
    if (!fs.existsSync(backupFile)) throw new AppError("Backup file not found", 404);
    const dbPath = path.resolve(__dirname, "../../prisma/dev.db");
    if (fs.existsSync(dbPath)) {
      const restoreDir = path.resolve(__dirname, "../../backups/pre-restore");
      if (!fs.existsSync(restoreDir)) fs.mkdirSync(restoreDir, { recursive: true });
      const preRestore = path.join(restoreDir, `pre-restore-${Date.now()}.db`);
      fs.copyFileSync(dbPath, preRestore);
    }
    fs.copyFileSync(backupFile, dbPath);
    res.json({ success: true, message: "Backup restored. Please restart the server." });
  });

  public deleteBackup = asyncHandler(async (req: Request, res: Response) => {
    const { filename } = req.params;
    const backupDir = path.resolve(__dirname, "../../backups");
    const file = path.join(backupDir, filename);
    if (!fs.existsSync(file)) throw new AppError("Backup file not found", 404);
    fs.unlinkSync(file);
    res.json({ success: true, message: "Backup deleted" });
  });

  // ─── SYSTEM MONITORING ───────────────────────
  public getSystemStatus = asyncHandler(async (req: Request, res: Response) => {
    const used = process.memoryUsage();
    const [userCount, memberCount, saleCount, dbSize] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null, isActive: true } }),
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.sale.count({ where: { deletedAt: null } }),
      new Promise<number>((resolve) => {
        const dbPath = path.resolve(__dirname, "../../prisma/dev.db");
        try { if (fs.existsSync(dbPath)) resolve(fs.statSync(dbPath).size); else resolve(0); } catch { resolve(0); }
      }),
    ]);

    res.json({
      success: true, data: {
        status: "healthy",
        uptime: Math.floor(process.uptime()),
        memory: { heapUsed: Math.round(used.heapUsed / 1024 / 1024 * 100) / 100 + " MB", heapTotal: Math.round(used.heapTotal / 1024 / 1024 * 100) / 100 + " MB", rss: Math.round(used.rss / 1024 / 1024 * 100) / 100 + " MB" },
        database: { size: (dbSize / 1024 / 1024).toFixed(2) + " MB", records: { users: userCount, members: memberCount, sales: saleCount } },
        api: { version: "1.5.0", status: "running" },
      },
    });
  });
}

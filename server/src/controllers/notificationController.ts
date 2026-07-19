import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";

export class NotificationController {
  public list = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { page = "1", limit = "20", unread } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const where: any = { userId };
    if (unread === "true") where.isRead = false;
    const [items, total] = await Promise.all([
      prisma.notification.findMany({ where, orderBy: { createdAt: "desc" }, skip: (p - 1) * l, take: l }),
      prisma.notification.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  public markRead = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { id } = req.params;
    const notification = await prisma.notification.findFirst({ where: { id, userId } });
    if (!notification) throw new AppError("Notification not found", 404);
    await prisma.notification.update({ where: { id }, data: { isRead: true, readAt: new Date() } });
    res.json({ success: true, message: "Notification marked as read" });
  });

  public markAllRead = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    await prisma.notification.updateMany({ where: { userId, isRead: false }, data: { isRead: true, readAt: new Date() } });
    res.json({ success: true, message: "All notifications marked as read" });
  });

  public getUnreadCount = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const count = await prisma.notification.count({ where: { userId, isRead: false } });
    res.json({ success: true, data: { count } });
  });

  public delete = asyncHandler(async (req: Request, res: Response) => {
    const userId = (req as any).user?.userId;
    const { id } = req.params;
    await prisma.notification.deleteMany({ where: { id, userId } });
    res.json({ success: true, message: "Notification deleted" });
  });
}

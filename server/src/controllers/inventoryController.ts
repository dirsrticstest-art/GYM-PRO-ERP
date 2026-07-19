import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import {
  createWarehouseSchema, updateWarehouseSchema, warehouseQuerySchema,
  createZoneSchema, updateZoneSchema, createShelfSchema, updateShelfSchema,
  inventoryQuerySchema, updateInventorySchema,
  stockInSchema, stockOutSchema, adjustStockSchema, transferSchema,
  movementQuerySchema, inventoryDashboardQuerySchema,
} from "../validators/inventoryValidator";

/**
 * @swagger
 * tags:
 *   name: Inventory
 *   description: Warehouse & Enterprise Inventory Management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Warehouse:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         name: { type: string }
 *         code: { type: string }
 *         capacity: { type: integer }
 *         isActive: { type: boolean }
 *     InventoryItem:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         quantity: { type: integer }
 *         minStock: { type: integer }
 *         averageCost: { type: number }
 *     StockMovement:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         type: { type: string }
 *         quantity: { type: integer }
 *         beforeQty: { type: integer }
 *         afterQty: { type: integer }
 *     Transfer:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         transferNo: { type: string }
 *         quantity: { type: integer }
 *         status: { type: string }
 */
export class InventoryController {
  // ─── WAREHOUSE CRUD ──────────────────────────
  public listWarehouses = asyncHandler(async (req: Request, res: Response) => {
    const query = warehouseQuerySchema.parse(req.query);
    const { search, branchId, isActive, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.OR = [{ name: { contains: search } }, { code: { contains: search } }, { description: { contains: search } }];
    if (branchId) where.branchId = branchId;
    if (isActive !== undefined) where.isActive = isActive;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.warehouse.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: { branch: { select: { id: true, name: true, code: true } }, _count: { select: { zones: true, inventory: true } } },
      }),
      prisma.warehouse.count({ where }),
    ]);
    const formatted = items.map((w) => ({ ...w, zoneCount: w._count.zones, productCount: w._count.inventory, _count: undefined }));
    res.json({ success: true, data: formatted, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getWarehouse = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const warehouse = await prisma.warehouse.findFirst({
      where: { id, deletedAt: null },
      include: {
        branch: { select: { id: true, name: true } },
        zones: { where: { deletedAt: null }, include: { shelves: { where: { deletedAt: null } } }, orderBy: { name: "asc" } },
        _count: { select: { inventory: true } },
      },
    });
    if (!warehouse) throw new AppError("Warehouse not found", 404);
    res.json({ success: true, data: { ...warehouse, productCount: warehouse._count.inventory, _count: undefined } });
  });

  public createWarehouse = asyncHandler(async (req: Request, res: Response) => {
    const data = createWarehouseSchema.parse(req.body);
    const existing = await prisma.warehouse.findUnique({ where: { code: data.code } });
    if (existing) {
      if (!existing.deletedAt) throw new AppError("Warehouse code already exists", 409);
      const restored = await prisma.warehouse.update({ where: { id: existing.id }, data: { ...data, deletedAt: null, isActive: true } });
      return res.json({ success: true, data: restored, message: "Warehouse restored" });
    }
    const warehouse = await prisma.warehouse.create({ data });
    res.status(201).json({ success: true, data: warehouse });
  });

  public updateWarehouse = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.warehouse.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Warehouse not found", 404);
    const data = updateWarehouseSchema.parse(req.body);
    if (data.code && data.code !== existing.code) {
      const dup = await prisma.warehouse.findUnique({ where: { code: data.code } });
      if (dup) throw new AppError("Code already in use", 409);
    }
    const warehouse = await prisma.warehouse.update({ where: { id }, data });
    res.json({ success: true, data: warehouse });
  });

  public deleteWarehouse = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.warehouse.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Warehouse not found", 404);
    await prisma.warehouse.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Warehouse deleted successfully" });
  });

  // ─── ZONES ────────────────────────────────────
  public createZone = asyncHandler(async (req: Request, res: Response) => {
    const data = createZoneSchema.parse(req.body);
    const warehouse = await prisma.warehouse.findFirst({ where: { id: data.warehouseId, deletedAt: null } });
    if (!warehouse) throw new AppError("Warehouse not found", 404);
    const zone = await prisma.warehouseZone.create({ data });
    res.status(201).json({ success: true, data: zone });
  });

  public updateZone = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.warehouseZone.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Zone not found", 404);
    const data = updateZoneSchema.parse(req.body);
    const zone = await prisma.warehouseZone.update({ where: { id }, data });
    res.json({ success: true, data: zone });
  });

  public deleteZone = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.warehouseZone.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Zone not found", 404);
    await prisma.warehouseZone.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Zone deleted successfully" });
  });

  // ─── SHELVES ──────────────────────────────────
  public createShelf = asyncHandler(async (req: Request, res: Response) => {
    const data = createShelfSchema.parse(req.body);
    const zone = await prisma.warehouseZone.findFirst({ where: { id: data.zoneId, deletedAt: null } });
    if (!zone) throw new AppError("Zone not found", 404);
    const shelf = await prisma.warehouseShelf.create({ data });
    res.status(201).json({ success: true, data: shelf });
  });

  public updateShelf = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.warehouseShelf.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Shelf not found", 404);
    const data = updateShelfSchema.parse(req.body);
    const shelf = await prisma.warehouseShelf.update({ where: { id }, data });
    res.json({ success: true, data: shelf });
  });

  public deleteShelf = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.warehouseShelf.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Shelf not found", 404);
    await prisma.warehouseShelf.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Shelf deleted successfully" });
  });

  // ─── INVENTORY ────────────────────────────────
  public listInventory = asyncHandler(async (req: Request, res: Response) => {
    const query = inventoryQuerySchema.parse(req.query);
    const { search, warehouseId, zoneId, branchId, lowStock, nearExpiry, expired, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.product = { OR: [{ name: { contains: search } }, { sku: { contains: search } }] };
    if (warehouseId) where.warehouseId = warehouseId;
    if (zoneId) where.zoneId = zoneId;
    if (branchId) where.branchId = branchId;
    if (lowStock) where.quantity = { lte: prisma.inventory.fields.minStock };
    if (nearExpiry) where.expiryDate = { not: null, lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), gte: new Date() };
    if (expired) where.expiryDate = { not: null, lte: new Date() };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.inventory.findMany({
        where, skip, take: limit, orderBy: { [sortBy === "product.name" ? "product" : sortBy]: sortBy === "product.name" ? { name: sortOrder } : sortOrder } as any,
        include: {
          product: { select: { id: true, name: true, sku: true, barcode: true, price: true, costPrice: true, image: true, unit: true, isActive: true } },
          warehouse: { select: { id: true, name: true, code: true } },
          zone: { select: { id: true, name: true } },
          batches: { where: { isExpired: false }, orderBy: { expiresAt: "asc" } },
        },
      }),
      prisma.inventory.count({ where }),
    ]);

    const value = items.reduce((sum, i) => sum + (i.averageCost || 0) * i.quantity, 0);
    res.json({ success: true, data: items, meta: { totalValue: value }, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getInventory = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const item = await prisma.inventory.findFirst({
      where: { id, deletedAt: null },
      include: {
        product: true,
        warehouse: { select: { id: true, name: true, code: true } },
        zone: { select: { id: true, name: true } },
        batches: true,
      },
    });
    if (!item) throw new AppError("Inventory record not found", 404);
    res.json({ success: true, data: item });
  });

  public updateInventory = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.inventory.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Inventory record not found", 404);
    const data = updateInventorySchema.parse(req.body);
    const item = await prisma.inventory.update({ where: { id }, data });
    res.json({ success: true, data: item });
  });

  // ─── STOCK MOVEMENTS ─────────────────────────
  private async createMovement(data: { productId: string; warehouseId?: string | null; userId?: string; type: string; quantity: number; beforeQty: number; afterQty: number; reference?: string; referenceId?: string; notes?: string | null }) {
    return prisma.stockMovement.create({ data: { ...data, warehouseId: data.warehouseId || undefined } as any });
  }

  public stockIn = asyncHandler(async (req: Request, res: Response) => {
    const data = stockInSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const product = await prisma.product.findFirst({ where: { id: data.productId, deletedAt: null } });
    if (!product) throw new AppError("Product not found", 404);

    const invWhere: any = { productId: data.productId };
    if (data.warehouseId) invWhere.warehouseId = data.warehouseId;
    else invWhere.warehouseId = null;

    let inventory = await prisma.inventory.findFirst({ where: invWhere });
    const beforeQty = inventory?.quantity || 0;
    const afterQty = beforeQty + data.quantity;

    if (inventory) {
      const newAvgCost = inventory.averageCost > 0
        ? ((inventory.averageCost * beforeQty) + (data.unitCost * data.quantity)) / afterQty
        : (data.unitCost || 0);
      inventory = await prisma.inventory.update({
        where: { id: inventory.id },
        data: { quantity: afterQty, incomingQty: { increment: data.quantity }, averageCost: Math.round(newAvgCost * 100) / 100 },
      });
    } else {
      inventory = await prisma.inventory.create({
        data: { productId: data.productId, warehouseId: data.warehouseId || null, zoneId: data.zoneId || null, quantity: data.quantity, incomingQty: data.quantity, averageCost: data.unitCost || 0 },
      });
    }

    if (data.batchNo || data.serialNo) {
      await prisma.inventoryBatch.create({
        data: { inventoryId: inventory.id, batchNo: data.batchNo, serialNo: data.serialNo, quantity: data.quantity, unitCost: data.unitCost || 0, manufacturedAt: data.manufacturedAt ? new Date(data.manufacturedAt) : undefined, expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined },
      });
    }

    await prisma.product.update({ where: { id: data.productId }, data: { stock: { increment: data.quantity } } });
    await this.createMovement({ productId: data.productId, warehouseId: data.warehouseId || null, userId, type: "STOCK_IN", quantity: data.quantity, beforeQty, afterQty, notes: data.notes });

    res.json({ success: true, data: inventory, message: "Stock added successfully" });
  });

  public stockOut = asyncHandler(async (req: Request, res: Response) => {
    const data = stockOutSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const product = await prisma.product.findFirst({ where: { id: data.productId, deletedAt: null } });
    if (!product) throw new AppError("Product not found", 404);

    const invWhere: any = { productId: data.productId };
    if (data.warehouseId) invWhere.warehouseId = data.warehouseId;
    const inventory = await prisma.inventory.findFirst({ where: invWhere });
    if (!inventory || inventory.quantity < data.quantity) throw new AppError("Insufficient stock", 400);

    const beforeQty = inventory.quantity;
    const afterQty = beforeQty - data.quantity;

    await prisma.inventory.update({
      where: { id: inventory.id },
      data: { quantity: afterQty, outgoingQty: { increment: data.quantity } },
    });
    await prisma.product.update({ where: { id: data.productId }, data: { stock: { decrement: data.quantity } } });
    await this.createMovement({ productId: data.productId, warehouseId: data.warehouseId || null, userId, type: "STOCK_OUT", quantity: -data.quantity, beforeQty, afterQty, notes: data.notes, reference: data.reason });

    res.json({ success: true, message: "Stock removed successfully", data: { beforeQty, afterQty } });
  });

  public adjustStock = asyncHandler(async (req: Request, res: Response) => {
    const data = adjustStockSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const product = await prisma.product.findFirst({ where: { id: data.productId, deletedAt: null } });
    if (!product) throw new AppError("Product not found", 404);

    const invWhere: any = { productId: data.productId };
    if (data.warehouseId) invWhere.warehouseId = data.warehouseId;
    let inventory = await prisma.inventory.findFirst({ where: invWhere });
    const beforeQty = inventory?.quantity || 0;
    const diff = data.newQuantity - beforeQty;

    if (inventory) {
      inventory = await prisma.inventory.update({ where: { id: inventory.id }, data: { quantity: data.newQuantity } });
    } else {
      inventory = await prisma.inventory.create({ data: { productId: data.productId, warehouseId: data.warehouseId || null, quantity: data.newQuantity } });
    }

    const totalDiff = data.newQuantity - product.stock;
    await prisma.product.update({ where: { id: data.productId }, data: { stock: { increment: totalDiff } } });
    await this.createMovement({ productId: data.productId, warehouseId: data.warehouseId || null, userId, type: "ADJUSTMENT", quantity: diff, beforeQty, afterQty: data.newQuantity, notes: data.notes });

    res.json({ success: true, message: "Stock adjusted successfully", data: { beforeQty, afterQty: data.newQuantity, difference: diff } });
  });

  // ─── TRANSFERS ────────────────────────────────
  public createTransfer = asyncHandler(async (req: Request, res: Response) => {
    const data = transferSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const product = await prisma.product.findFirst({ where: { id: data.productId, deletedAt: null } });
    if (!product) throw new AppError("Product not found", 404);

    if (data.fromWarehouseId) {
      const srcInv = await prisma.inventory.findFirst({ where: { productId: data.productId, warehouseId: data.fromWarehouseId } });
      if (!srcInv || srcInv.quantity < data.quantity) throw new AppError("Insufficient stock in source warehouse", 400);
    }

    const count = await prisma.transfer.count();
    const transferNo = `TRF-${String(count + 1).padStart(6, "0")}`;

    const transfer = await prisma.$transaction(async (tx) => {
      if (data.fromWarehouseId) {
        const srcInv = await tx.inventory.findFirst({ where: { productId: data.productId, warehouseId: data.fromWarehouseId } });
        if (srcInv) {
          await tx.inventory.update({ where: { id: srcInv.id }, data: { quantity: { decrement: data.quantity }, outgoingQty: { increment: data.quantity } } });
          await tx.stockMovement.create({ data: { productId: data.productId, warehouseId: data.fromWarehouseId, userId, type: "TRANSFER_OUT", quantity: -data.quantity, beforeQty: srcInv.quantity, afterQty: srcInv.quantity - data.quantity, reference: transferNo } });
        }
      }

      if (data.toWarehouseId) {
        let dstInv = await tx.inventory.findFirst({ where: { productId: data.productId, warehouseId: data.toWarehouseId } });
        if (dstInv) {
          await tx.inventory.update({ where: { id: dstInv.id }, data: { quantity: { increment: data.quantity }, incomingQty: { increment: data.quantity } } });
        } else {
          dstInv = await tx.inventory.create({ data: { productId: data.productId, warehouseId: data.toWarehouseId, quantity: data.quantity, incomingQty: data.quantity } });
        }
        await tx.stockMovement.create({ data: { productId: data.productId, warehouseId: data.toWarehouseId, userId, type: "TRANSFER_IN", quantity: data.quantity, beforeQty: dstInv.quantity - data.quantity, afterQty: dstInv.quantity, reference: transferNo } });
      }

      if (data.fromWarehouseId || data.fromBranchId) {
        await tx.product.update({ where: { id: data.productId }, data: { stock: { decrement: data.quantity } } });
      }
      if (data.toWarehouseId || data.toBranchId) {
        await tx.product.update({ where: { id: data.productId }, data: { stock: { increment: data.quantity } } });
      }

      return tx.transfer.create({
        data: {
          transferNo, productId: data.productId, quantity: data.quantity, status: "COMPLETED",
          fromWarehouseId: data.fromWarehouseId, toWarehouseId: data.toWarehouseId,
          fromBranchId: data.fromBranchId, toBranchId: data.toBranchId,
          sentById: userId, sentAt: new Date(), receivedAt: new Date(),
          notes: data.notes,
        },
      });
    });

    res.status(201).json({ success: true, data: transfer });
  });

  public listTransfers = asyncHandler(async (req: Request, res: Response) => {
    const { page = "1", limit = "20", status } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const where: any = { deletedAt: null };
    if (status) where.status = status;
    const skip = (p - 1) * l;

    const [items, total] = await Promise.all([
      prisma.transfer.findMany({
        where, skip, take: l, orderBy: { createdAt: "desc" },
        include: {
          fromWarehouse: { select: { id: true, name: true, code: true } },
          toWarehouse: { select: { id: true, name: true, code: true } },
        } as any,
      }),
      prisma.transfer.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  public getTransfer = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const transfer = await prisma.transfer.findFirst({
      where: { id, deletedAt: null },
      include: { fromWarehouse: true, toWarehouse: true, sentBy: { select: { firstName: true, lastName: true } }, receivedBy: { select: { firstName: true, lastName: true } } } as any,
    });
    if (!transfer) throw new AppError("Transfer not found", 404);
    res.json({ success: true, data: transfer });
  });

  // ─── MOVEMENT HISTORY ────────────────────────
  public listMovements = asyncHandler(async (req: Request, res: Response) => {
    const query = movementQuerySchema.parse(req.query);
    const { productId, warehouseId, type, dateFrom, dateTo, page, limit } = query;
    const where: any = {};
    if (productId) where.productId = productId;
    if (warehouseId) where.warehouseId = warehouseId;
    if (type) where.type = type;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.stockMovement.findMany({
        where, skip, take: limit, orderBy: { createdAt: "desc" },
        include: { product: { select: { id: true, name: true, sku: true } }, warehouse: { select: { id: true, name: true } } },
      }),
      prisma.stockMovement.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  // ─── DASHBOARD ────────────────────────────────
  public getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const [totalProducts, totalWarehouses, lowStockCount, outOfStock, nearExpiry, expired, totalValue] = await Promise.all([
      prisma.product.count({ where: { deletedAt: null, isActive: true } }),
      prisma.warehouse.count({ where: { deletedAt: null, isActive: true } }),
      prisma.inventory.count({ where: { quantity: { gt: 0, lte: prisma.inventory.fields.minStock } } }),
      prisma.inventory.count({ where: { quantity: 0 } }),
      prisma.inventory.count({ where: { expiryDate: { not: null, lte: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), gte: new Date() } } }),
      prisma.inventory.count({ where: { expiryDate: { not: null, lte: new Date() } } }),
      (async () => {
        const invs = await prisma.inventory.findMany({ select: { quantity: true, averageCost: true } });
        return invs.reduce((sum, i) => sum + (i.averageCost || 0) * i.quantity, 0);
      })(),
    ]);

    const recentMovements = await prisma.stockMovement.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { product: { select: { name: true, sku: true } }, warehouse: { select: { name: true } } } });

    res.json({
      success: true, data: {
        totalProducts, totalWarehouses, lowStockCount, outOfStock, nearExpiry, expired,
        totalValue: Math.round(totalValue * 100) / 100,
        recentMovements,
      },
    });
  });
}

import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import {
  createSupplierSchema, updateSupplierSchema, supplierQuerySchema,
  createContactSchema, updateContactSchema,
  createPurchaseOrderSchema, updatePurchaseOrderSchema, purchaseOrderQuerySchema,
  receiveItemsSchema, approveOrderSchema,
  createPaymentSchema, createPurchaseReturnSchema, procurementDashboardQuerySchema,
} from "../validators/procurementValidator";

export class ProcurementController {
  // ─── SUPPLIER CRUD ────────────────────────────
  public listSuppliers = asyncHandler(async (req: Request, res: Response) => {
    const query = supplierQuerySchema.parse(req.query);
    const { search, category, isActive, blacklisted, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.OR = [{ name: { contains: search } }, { code: { contains: search } }, { email: { contains: search } }, { contactName: { contains: search } }];
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive;
    if (blacklisted !== undefined) where.blacklisted = blacklisted;
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.supplier.findMany({ where, skip, take: limit, orderBy: { [sortBy]: sortOrder }, include: { _count: { select: { purchaseOrders: true, products: true } } } }),
      prisma.supplier.count({ where }),
    ]);
    const formatted = items.map((s) => ({ ...s, orderCount: s._count.purchaseOrders, productCount: s._count.products, _count: undefined }));
    res.json({ success: true, data: formatted, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getSupplier = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const supplier = await prisma.supplier.findFirst({
      where: { id, deletedAt: null },
      include: {
        contacts: { orderBy: { isPrimary: "desc" } },
        _count: { select: { purchaseOrders: true, products: true, payments: true } },
        purchaseOrders: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 10 },
      },
    });
    if (!supplier) throw new AppError("Supplier not found", 404);
    res.json({ success: true, data: { ...supplier, _count: undefined } });
  });

  public createSupplier = asyncHandler(async (req: Request, res: Response) => {
    const data = createSupplierSchema.parse(req.body);
    const existing = await prisma.supplier.findUnique({ where: { code: data.code } });
    if (existing) {
      if (!existing.deletedAt) throw new AppError("Supplier code already exists", 409);
      const restored = await prisma.supplier.update({ where: { id: existing.id }, data: { ...data, deletedAt: null, isActive: true } });
      return res.json({ success: true, data: restored, message: "Supplier restored" });
    }
    if (data.email) {
      const dup = await prisma.supplier.findFirst({ where: { email: data.email, deletedAt: null } });
      if (dup) throw new AppError("Email already in use", 409);
    }
    const supplier = await prisma.supplier.create({ data });
    res.status(201).json({ success: true, data: supplier });
  });

  public updateSupplier = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.supplier.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Supplier not found", 404);
    const data = updateSupplierSchema.parse(req.body);
    if (data.code && data.code !== existing.code) {
      const dup = await prisma.supplier.findUnique({ where: { code: data.code } });
      if (dup) throw new AppError("Code already in use", 409);
    }
    if (data.email && data.email !== existing.email) {
      const dup = await prisma.supplier.findFirst({ where: { email: data.email, deletedAt: null, id: { not: id } } });
      if (dup) throw new AppError("Email already in use", 409);
    }
    const supplier = await prisma.supplier.update({ where: { id }, data });
    res.json({ success: true, data: supplier });
  });

  public deleteSupplier = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.supplier.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Supplier not found", 404);
    await prisma.supplier.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Supplier deleted successfully" });
  });

  // ─── CONTACTS ─────────────────────────────────
  public createContact = asyncHandler(async (req: Request, res: Response) => {
    const data = createContactSchema.parse(req.body);
    const supplier = await prisma.supplier.findFirst({ where: { id: data.supplierId, deletedAt: null } });
    if (!supplier) throw new AppError("Supplier not found", 404);
    const contact = await prisma.supplierContact.create({ data });
    res.status(201).json({ success: true, data: contact });
  });

  public updateContact = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.supplierContact.findFirst({ where: { id } });
    if (!existing) throw new AppError("Contact not found", 404);
    const data = updateContactSchema.parse(req.body);
    const contact = await prisma.supplierContact.update({ where: { id }, data });
    res.json({ success: true, data: contact });
  });

  public deleteContact = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.supplierContact.findFirst({ where: { id } });
    if (!existing) throw new AppError("Contact not found", 404);
    await prisma.supplierContact.delete({ where: { id } });
    res.json({ success: true, message: "Contact deleted" });
  });

  // ─── PURCHASE ORDERS ──────────────────────────
  public listPurchaseOrders = asyncHandler(async (req: Request, res: Response) => {
    const query = purchaseOrderQuerySchema.parse(req.query);
    const { search, supplierId, status, paymentStatus, dateFrom, dateTo, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.orderNo = { contains: search };
    if (supplierId) where.supplierId = supplierId;
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (dateFrom || dateTo) { where.createdAt = {}; if (dateFrom) where.createdAt.gte = new Date(dateFrom); if (dateTo) where.createdAt.lte = new Date(dateTo); }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: { supplier: { select: { id: true, name: true, code: true } }, _count: { select: { items: true } } },
      }),
      prisma.purchaseOrder.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getPurchaseOrder = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const po = await prisma.purchaseOrder.findFirst({
      where: { id, deletedAt: null },
      include: {
        supplier: true,
        warehouse: { select: { id: true, name: true, code: true } },
        items: { include: { product: { select: { id: true, name: true, sku: true, barcode: true, unit: true } }, warehouse: { select: { name: true } } } },
        returns: { include: { items: { include: { product: { select: { name: true } } } } } },
        payments: true,
      },
    });
    if (!po) throw new AppError("Purchase order not found", 404);
    res.json({ success: true, data: po });
  });

  public createPurchaseOrder = asyncHandler(async (req: Request, res: Response) => {
    const data = createPurchaseOrderSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const supplier = await prisma.supplier.findFirst({ where: { id: data.supplierId, deletedAt: null } });
    if (!supplier) throw new AppError("Supplier not found", 404);

    const count = await prisma.purchaseOrder.count();
    const orderNo = `PO-${String(count + 1).padStart(6, "0")}`;
    let subtotal = 0;
    const itemsData = data.items.map((item) => {
      const lineTotal = item.quantity * item.unitCost;
      subtotal += lineTotal;
      return { productId: item.productId, quantity: item.quantity, unitCost: item.unitCost, discount: item.discount || 0, tax: item.tax || 0, total: lineTotal, batchNo: item.batchNo, expiryDate: item.expiryDate ? new Date(item.expiryDate) : undefined, warehouseId: item.warehouseId || data.warehouseId, notes: item.notes };
    });
    const tax = Math.round(subtotal * 0.14 * 100) / 100;
    const total = subtotal + tax;

    const po = await prisma.purchaseOrder.create({
      data: { orderNo, supplierId: data.supplierId, userId, warehouseId: data.warehouseId, subtotal, tax, total, notes: data.notes, expectedAt: data.expectedAt ? new Date(data.expectedAt) : undefined, items: { create: itemsData } },
      include: { items: { include: { product: { select: { name: true, sku: true } } } }, supplier: { select: { name: true } } },
    });
    res.status(201).json({ success: true, data: po });
  });

  public updatePurchaseOrder = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.purchaseOrder.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Purchase order not found", 404);
    if (existing.status !== "DRAFT") throw new AppError("Cannot modify non-draft order", 400);
    const data = updatePurchaseOrderSchema.parse(req.body);
    let subtotal = existing.subtotal;
    if (data.items) {
      await prisma.purchaseItem.deleteMany({ where: { purchaseOrderId: id } });
      subtotal = 0;
      for (const item of data.items) {
        const total = item.quantity * item.unitCost;
        subtotal += total;
        await prisma.purchaseItem.create({
          data: { purchaseOrderId: id, productId: item.productId, quantity: item.quantity, unitCost: item.unitCost, discount: item.discount || 0, tax: item.tax || 0, total, batchNo: item.batchNo, expiryDate: item.expiryDate ? new Date(item.expiryDate) : undefined, warehouseId: item.warehouseId || data.warehouseId || existing.warehouseId, notes: item.notes },
        });
      }
    }
    const tax = Math.round(subtotal * 0.14 * 100) / 100;
    const updateData: any = { subtotal, tax, total: subtotal + tax };
    if (data.supplierId) updateData.supplierId = data.supplierId;
    if (data.warehouseId !== undefined) updateData.warehouseId = data.warehouseId;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.expectedAt !== undefined) updateData.expectedAt = new Date(data.expectedAt as string);
    const po = await prisma.purchaseOrder.update({ where: { id }, data: updateData, include: { items: { include: { product: { select: { name: true } } } }, supplier: { select: { name: true } } } });
    res.json({ success: true, data: po });
  });

  public deletePurchaseOrder = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.purchaseOrder.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Purchase order not found", 404);
    await prisma.purchaseOrder.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Purchase order deleted" });
  });

  // ─── APPROVAL ─────────────────────────────────
  public approveOrder = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = approveOrderSchema.parse(req.body);
    const po = await prisma.purchaseOrder.findFirst({ where: { id, deletedAt: null } });
    if (!po) throw new AppError("Purchase order not found", 404);
    if (po.status !== "DRAFT" && po.status !== "PENDING") throw new AppError("Order cannot be approved in current status", 400);
    const update: any = { status: data.status, approvedAt: data.status === "APPROVED" ? new Date() : undefined };
    if (data.rejectionReason) update.rejectionReason = data.rejectionReason;
    const updated = await prisma.purchaseOrder.update({ where: { id }, data: update });
    res.json({ success: true, data: updated, message: data.status === "APPROVED" ? "Order approved" : "Order rejected" });
  });

  // ─── RECEIVING ────────────────────────────────
  public receiveItems = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = receiveItemsSchema.parse(req.body);
    const po = await prisma.purchaseOrder.findFirst({
      where: { id, deletedAt: null },
      include: { items: true },
    });
    if (!po) throw new AppError("Purchase order not found", 404);
    if (po.status !== "APPROVED" && po.status !== "ORDERED") throw new AppError("Order must be approved before receiving", 400);

    await prisma.$transaction(async (tx) => {
      for (const ri of data.items) {
        const item = po.items.find((i) => i.id === ri.itemId);
        if (!item) continue;
        const newReceivedQty = item.receivedQty + ri.receivedQty;
        if (newReceivedQty > item.quantity) throw new AppError(`Cannot receive more than ordered quantity for item ${item.id}`, 400);
        await tx.purchaseItem.update({ where: { id: item.id }, data: { receivedQty: newReceivedQty, batchNo: ri.batchNo || item.batchNo, expiryDate: ri.expiryDate ? new Date(ri.expiryDate) : item.expiryDate } });
        if (ri.receivedQty > 0) {
          const invWhere: any = { productId: item.productId };
          const whId = item.warehouseId || po.warehouseId;
          if (whId) invWhere.warehouseId = whId;
          let inv = await tx.inventory.findFirst({ where: invWhere });
          if (inv) {
            const newAvgCost = inv.averageCost > 0 ? ((inv.averageCost * inv.quantity) + (item.unitCost * ri.receivedQty)) / (inv.quantity + ri.receivedQty) : item.unitCost;
            await tx.inventory.update({ where: { id: inv.id }, data: { quantity: { increment: ri.receivedQty }, incomingQty: { increment: ri.receivedQty }, averageCost: Math.round(newAvgCost * 100) / 100 } });
          } else {
            await tx.inventory.create({ data: { productId: item.productId, warehouseId: whId || null, quantity: ri.receivedQty, incomingQty: ri.receivedQty, averageCost: item.unitCost } });
          }
          await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: ri.receivedQty }, costPrice: item.unitCost } });
          await tx.stockMovement.create({ data: { productId: item.productId, warehouseId: whId || null, type: "PURCHASE_IN", quantity: ri.receivedQty, beforeQty: 0, afterQty: ri.receivedQty, reference: po.orderNo, notes: "Purchase receiving" } });
        }
      }

      const updatedItems = await tx.purchaseItem.findMany({ where: { purchaseOrderId: id } });
      const allReceived = updatedItems.every((i) => i.receivedQty >= i.quantity);
      await tx.purchaseOrder.update({ where: { id }, data: { status: allReceived ? "COMPLETED" : "RECEIVING", receivedAt: allReceived ? new Date() : undefined } });
    });

    const updated = await prisma.purchaseOrder.findFirst({ where: { id }, include: { items: true } });
    res.json({ success: true, data: updated, message: "Items received successfully" });
  });

  // ─── RETURNS ──────────────────────────────────
  public createReturn = asyncHandler(async (req: Request, res: Response) => {
    const data = createPurchaseReturnSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const po = await prisma.purchaseOrder.findFirst({
      where: { id: data.purchaseOrderId, deletedAt: null },
      include: { items: true },
    });
    if (!po) throw new AppError("Purchase order not found", 404);
    const count = await prisma.purchaseReturn.count();
    const returnNo = `PR-${String(count + 1).padStart(6, "0")}`;
    let total = 0;
    const returnItems = data.items.map((item) => {
      const lineTotal = item.quantity * item.unitCost;
      total += lineTotal;
      return { productId: item.productId, quantity: item.quantity, unitCost: item.unitCost, total: lineTotal, reason: item.reason };
    });

    await prisma.$transaction(async (tx) => {
      for (const ri of returnItems) {
        await tx.product.update({ where: { id: ri.productId }, data: { stock: { decrement: ri.quantity } } });
        const inv = await tx.inventory.findFirst({ where: { productId: ri.productId } });
        if (inv) {
          await tx.inventory.update({ where: { id: inv.id }, data: { quantity: { decrement: ri.quantity }, outgoingQty: { increment: ri.quantity } } });
        }
      }
      await tx.purchaseReturn.create({
        data: { returnNo, purchaseOrderId: data.purchaseOrderId, supplierId: po.supplierId, userId, reason: data.reason, total, notes: data.notes, items: { create: returnItems } },
      });
    });

    res.status(201).json({ success: true, message: "Return processed", data: { returnNo, total } });
  });

  public listReturns = asyncHandler(async (req: Request, res: Response) => {
    const { page = "1", limit = "20" } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const [items, total] = await Promise.all([
      prisma.purchaseReturn.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" }, skip: (p - 1) * l, take: l,
        include: { supplier: { select: { name: true } }, purchaseOrder: { select: { orderNo: true } } },
      }),
      prisma.purchaseReturn.count({ where: { deletedAt: null } }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  // ─── PAYMENTS ─────────────────────────────────
  public createPayment = asyncHandler(async (req: Request, res: Response) => {
    const data = createPaymentSchema.parse(req.body);
    const supplier = await prisma.supplier.findFirst({ where: { id: data.supplierId, deletedAt: null } });
    if (!supplier) throw new AppError("Supplier not found", 404);

    const payment = await prisma.$transaction(async (tx) => {
      await tx.supplier.update({ where: { id: data.supplierId }, data: { balance: { decrement: data.amount } } });
      if (data.purchaseOrderId) {
        const po = await tx.purchaseOrder.findFirst({ where: { id: data.purchaseOrderId, deletedAt: null } });
        if (po) {
          const newPaid = po.paidAmount + data.amount;
          await tx.purchaseOrder.update({ where: { id: data.purchaseOrderId }, data: { paidAmount: newPaid, paymentStatus: newPaid >= po.total ? "PAID" : "PARTIAL" } });
        }
      }
      return tx.supplierPayment.create({ data: { purchaseOrderId: data.purchaseOrderId, supplierId: data.supplierId, amount: data.amount, method: data.method, reference: data.reference, notes: data.notes } });
    });
    res.status(201).json({ success: true, data: payment });
  });

  public listPayments = asyncHandler(async (req: Request, res: Response) => {
    const { supplierId, page = "1", limit = "20" } = req.query;
    const where: any = { deletedAt: null };
    if (supplierId) where.supplierId = supplierId;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const [items, total] = await Promise.all([
      prisma.supplierPayment.findMany({
        where, orderBy: { paidAt: "desc" }, skip: (p - 1) * l, take: l,
        include: { purchaseOrder: { select: { orderNo: true } } },
      }),
      prisma.supplierPayment.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  // ─── DASHBOARD ────────────────────────────────
  public getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const query = procurementDashboardQuerySchema.parse(req.query);
    let startDate: Date;
    const now = new Date();
    switch (query.period) {
      case "quarter": startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1); break;
      case "year": startDate = new Date(now.getFullYear(), 0, 1); break;
      default: startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const [totalSuppliers, activeSuppliers, pendingOrders, receivingOrders, completedOrders, periodPurchases, recentOrders] = await Promise.all([
      prisma.supplier.count({ where: { deletedAt: null } }),
      prisma.supplier.count({ where: { deletedAt: null, isActive: true } }),
      prisma.purchaseOrder.count({ where: { deletedAt: null, status: { in: ["PENDING", "APPROVED", "ORDERED"] } } }),
      prisma.purchaseOrder.count({ where: { deletedAt: null, status: "RECEIVING" } }),
      prisma.purchaseOrder.count({ where: { deletedAt: null, status: "COMPLETED" } }),
      prisma.purchaseOrder.aggregate({ where: { createdAt: { gte: startDate }, status: "COMPLETED" }, _sum: { total: true }, _count: true }),
      prisma.purchaseOrder.findMany({ orderBy: { createdAt: "desc" }, take: 10, include: { supplier: { select: { name: true } } } }),
    ]);

    res.json({
      success: true,
      data: {
        totalSuppliers, activeSuppliers, pendingOrders, receivingOrders, completedOrders,
        periodPurchases: periodPurchases._sum.total || 0,
        periodOrderCount: periodPurchases._count,
        recentOrders,
      },
    });
  });
}

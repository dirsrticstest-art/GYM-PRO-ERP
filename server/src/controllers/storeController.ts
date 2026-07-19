import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import { productQuerySchema, posCheckoutSchema, saleQuerySchema, createCustomerSchema, updateCustomerSchema, customerQuerySchema, refundSchema, storeDashboardQuerySchema, createProductSchema, updateProductSchema } from "../validators/storeValidator";

/**
 * @swagger
 * tags:
 *   name: Store
 *   description: Supplement Store & POS Management
 */

/**
 * @swagger
 * components:
 *   schemas:
 *     Product:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         sku: { type: string }
 *         name: { type: string }
 *         price: { type: number }
 *         stock: { type: integer }
 *         isActive: { type: boolean }
 *     Sale:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         invoiceNo: { type: string }
 *         grandTotal: { type: number }
 *         status: { type: string }
 *         paymentMethod: { type: string }
 *     Customer:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         code: { type: string }
 *         firstName: { type: string }
 *         lastName: { type: string }
 *         email: { type: string }
 *         totalSpent: { type: number }
 */
export class StoreController {
  public listProducts = asyncHandler(async (req: Request, res: Response) => {
    const query = productQuerySchema.parse(req.query);
    const { search, categoryId, brandId, isActive, lowStock, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
        { description: { contains: search } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (brandId) where.brandId = brandId;
    if (isActive !== undefined) where.isActive = isActive;
    if (lowStock) where.stock = { lte: prisma.product.fields.minStock };
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: { category: true, brand: true },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getProduct = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: { category: true, brand: true, supplier: true },
    });
    if (!product) throw new AppError("Product not found", 404);
    res.json({ success: true, data: product });
  });

  public createProduct = asyncHandler(async (req: Request, res: Response) => {
    const data = createProductSchema.parse(req.body);
    const existing = await prisma.product.findUnique({ where: { sku: data.sku } });
    if (existing) {
      if (!existing.deletedAt) throw new AppError("SKU already exists", 409);
      const restored = await prisma.product.update({ where: { id: existing.id }, data: { ...data, deletedAt: null, isActive: true } });
      return res.json({ success: true, data: restored, message: "Product restored from archive" });
    }
    const product = await prisma.product.create({ data });
    res.status(201).json({ success: true, data: product });
  });

  public updateProduct = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Product not found", 404);
    const data = updateProductSchema.parse(req.body);
    if (data.sku && data.sku !== existing.sku) {
      const dup = await prisma.product.findUnique({ where: { sku: data.sku } });
      if (dup) throw new AppError("SKU already in use", 409);
    }
    const product = await prisma.product.update({ where: { id }, data });
    res.json({ success: true, data: product });
  });

  public deleteProduct = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Product not found", 404);
    await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Product deleted successfully" });
  });

  public listCategories = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.productCategory.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } }, children: { where: { deletedAt: null } } },
      orderBy: { sortOrder: "asc" },
    });
    res.json({ success: true, data: items });
  });

  public createCategory = asyncHandler(async (req: Request, res: Response) => {
    const data = req.body;
    data.name = data.name?.trim();
    const existing = await prisma.productCategory.findUnique({ where: { name: data.name } });
    if (existing) {
      if (!existing.deletedAt) throw new AppError("Category already exists", 409);
      const restored = await prisma.productCategory.update({ where: { id: existing.id }, data: { ...data, deletedAt: null, isActive: true } });
      return res.json({ success: true, data: restored, message: "Category restored" });
    }
    const category = await prisma.productCategory.create({ data });
    res.status(201).json({ success: true, data: category });
  });

  public updateCategory = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.productCategory.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Category not found", 404);
    const data = req.body;
    if (data.name) data.name = data.name.trim();
    const category = await prisma.productCategory.update({ where: { id }, data });
    res.json({ success: true, data: category });
  });

  public deleteCategory = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.productCategory.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Category not found", 404);
    const count = await prisma.product.count({ where: { categoryId: id, deletedAt: null } });
    if (count > 0) throw new AppError("Cannot delete category with existing products", 400);
    await prisma.productCategory.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Category deleted successfully" });
  });

  public listBrands = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.brand.findMany({
      where: { deletedAt: null },
      include: { _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
    res.json({ success: true, data: items });
  });

  public createBrand = asyncHandler(async (req: Request, res: Response) => {
    const data = req.body;
    data.name = data.name?.trim();
    const existing = await prisma.brand.findUnique({ where: { name: data.name } });
    if (existing) {
      if (!existing.deletedAt) throw new AppError("Brand already exists", 409);
      const restored = await prisma.brand.update({ where: { id: existing.id }, data: { ...data, deletedAt: null, isActive: true } });
      return res.json({ success: true, data: restored, message: "Brand restored" });
    }
    const brand = await prisma.brand.create({ data });
    res.status(201).json({ success: true, data: brand });
  });

  public updateBrand = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Brand not found", 404);
    const data = req.body;
    const brand = await prisma.brand.update({ where: { id }, data });
    res.json({ success: true, data: brand });
  });

  public deleteBrand = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Brand not found", 404);
    await prisma.brand.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Brand deleted successfully" });
  });

  public posSearch = asyncHandler(async (req: Request, res: Response) => {
    const { q } = req.query;
    if (!q || String(q).length < 1) throw new AppError("Search query is required", 400);
    const search = String(q);
    const products = await prisma.product.findMany({
      where: {
        deletedAt: null, isActive: true,
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
          { barcode: { contains: search } },
        ],
      },
      include: { category: true, brand: true },
      take: 20,
      orderBy: { name: "asc" },
    });
    res.json({ success: true, data: products });
  });

  public checkout = asyncHandler(async (req: Request, res: Response) => {
    const data = posCheckoutSchema.parse(req.body);
    const userId = (req as any).user?.userId;

    if (data.couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: data.couponCode } });
      if (!coupon || !coupon.isActive) throw new AppError("Invalid or inactive coupon", 400);
      if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AppError("Coupon has expired", 400);
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new AppError("Coupon usage limit reached", 400);
    }

    for (const item of data.items) {
      const product = await prisma.product.findFirst({ where: { id: item.productId, deletedAt: null, isActive: true } });
      if (!product) throw new AppError(`Product not found: ${item.productId}`, 404);
      if (product.stock < item.quantity) throw new AppError(`Insufficient stock for ${product.name}. Available: ${product.stock}`, 400);
    }

    const subtotal = data.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const appliedDiscount = data.discount || 0;
    const taxableAmount = subtotal - appliedDiscount;
    const tax = Math.round(taxableAmount * 0.14 * 100) / 100;
    const total = Math.round((taxableAmount + tax) * 100) / 100;

    const count = await prisma.sale.count();
    const invoiceNo = `INV-${String(count + 1).padStart(6, "0")}`;

    const sale = await prisma.$transaction(async (tx) => {
      for (const item of data.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      if (data.couponCode) {
        await tx.coupon.update({
          where: { code: data.couponCode },
          data: { usedCount: { increment: 1 } },
        });
      }

      if (data.memberId) {
        const points = Math.floor(total / 10);
        if (points > 0) {
          await tx.rewardPoint.create({
            data: { memberId: data.memberId, points, reason: `Purchase: ${invoiceNo}` },
          });
        }
      }

      const sale = await tx.sale.create({
        data: {
          invoiceNo,
          customerId: data.customerId,
          memberId: data.memberId,
          userId,
          subtotal,
          discount: appliedDiscount,
          tax,
          grandTotal: total,
          paymentMethod: data.payments.length === 1 ? data.payments[0].method : "SPLIT",
          status: "COMPLETED",
          notes: data.notes,
          items: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
              total: item.price * item.quantity,
            })),
          },
          payments: {
            create: data.payments.map((p) => ({
              amount: p.amount,
              method: p.method,
              reference: p.reference,
              status: "COMPLETED",
            })),
          },
        },
        include: { items: { include: { product: true } }, payments: true, customer: true },
      });

      if (data.customerId) {
        await tx.customer.update({
          where: { id: data.customerId },
          data: { totalSpent: { increment: total }, visitCount: { increment: 1 }, lastVisit: new Date() },
        });
      }

      return sale;
    });

    res.status(201).json({ success: true, data: sale });
  });

  public listSales = asyncHandler(async (req: Request, res: Response) => {
    const query = saleQuerySchema.parse(req.query);
    const { search, customerId, memberId, status, paymentMethod, dateFrom, dateTo, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.invoiceNo = { contains: search };
    if (customerId) where.customerId = customerId;
    if (memberId) where.memberId = memberId;
    if (status) where.status = status;
    if (paymentMethod) where.paymentMethod = paymentMethod;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) where.createdAt.gte = new Date(dateFrom);
      if (dateTo) where.createdAt.lte = new Date(dateTo);
    }
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.sale.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: {
          items: { include: { product: { select: { id: true, name: true, sku: true, image: true } } } },
          customer: { select: { id: true, firstName: true, lastName: true } },
          payments: true,
        },
      }),
      prisma.sale.count({ where }),
    ]);

    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getSale = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const sale = await prisma.sale.findFirst({
      where: { id, deletedAt: null },
      include: {
        items: { include: { product: true } },
        customer: true,
        payments: true,
        refunds: true,
      },
    });
    if (!sale) throw new AppError("Sale not found", 404);
    res.json({ success: true, data: sale });
  });

  public refundSale = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = refundSchema.parse(req.body);
    const sale = await prisma.sale.findFirst({
      where: { id, deletedAt: null },
      include: { items: { include: { product: true } } },
    });
    if (!sale) throw new AppError("Sale not found", 404);
    if (sale.status !== "COMPLETED") throw new AppError("Sale cannot be refunded", 400);
    if (data.amount > sale.grandTotal) throw new AppError("Refund amount cannot exceed sale total", 400);

    await prisma.$transaction(async (tx) => {
      for (const item of sale.items) {
        const refundQty = Math.min(item.quantity, Math.floor(data.amount / item.price));
        if (refundQty > 0) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: refundQty } },
          });
        }
      }

      await tx.saleRefund.create({
        data: { saleId: id, amount: data.amount, reason: data.reason, status: "COMPLETED" },
      });

      await tx.sale.update({
        where: { id },
        data: { status: "REFUNDED", refundedAt: new Date() },
      });
    });

    res.json({ success: true, message: "Sale refunded successfully" });
  });

  public getDashboardStats = asyncHandler(async (req: Request, res: Response) => {
    const query = storeDashboardQuerySchema.parse(req.query);
    const now = new Date();
    let startDate: Date;
    switch (query.period) {
      case "today":
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case "week": {
        const d = new Date(now);
        d.setDate(d.getDate() - d.getDay());
        startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        break;
      }
      case "month":
        startDate = new Date(now.getFullYear(), now.getMonth(), 1);
        break;
      case "year":
        startDate = new Date(now.getFullYear(), 0, 1);
        break;
    }

    const where = { deletedAt: null, createdAt: { gte: startDate }, status: "COMPLETED" as const };

    const [sales, revenueAgg, topProducts, categoryStats] = await Promise.all([
      prisma.sale.findMany({ where, orderBy: { createdAt: "desc" }, take: 10, include: { customer: { select: { firstName: true, lastName: true } } } }),
      prisma.sale.aggregate({ where, _sum: { grandTotal: true }, _count: true }),
      prisma.saleItem.groupBy({
        by: ["productId"],
        _sum: { quantity: true, total: true },
        orderBy: { _sum: { total: "desc" } },
        take: 10,
        where: { sale: { deletedAt: null, createdAt: { gte: startDate }, status: "COMPLETED" } },
      }),
      prisma.product.groupBy({
        by: ["categoryId"],
        _count: true,
        where: { deletedAt: null, isActive: true },
      }),
    ]);

    const topProductIds = topProducts.map((p) => p.productId);
    const products = topProductIds.length > 0
      ? await prisma.product.findMany({ where: { id: { in: topProductIds } }, select: { id: true, name: true, sku: true, price: true } })
      : [];

    const topProductsData = topProducts.map((p) => {
      const prod = products.find((pr) => pr.id === p.productId);
      return { productId: p.productId, name: prod?.name || "Unknown", sku: prod?.sku || "", quantity: p._sum.quantity || 0, total: p._sum.total || 0 };
    });

    const categories = await prisma.productCategory.findMany({ where: { id: { in: categoryStats.map((c) => c.categoryId).filter(Boolean) as string[] } }, select: { id: true, name: true } });
    const categoryData = categoryStats.map((c) => ({
      categoryId: c.categoryId,
      name: categories.find((cat) => cat.id === c.categoryId)?.name || "Uncategorized",
      count: c._count,
    }));

    const avgOrderValue = revenueAgg._count > 0 ? (revenueAgg._sum.grandTotal || 0) / revenueAgg._count : 0;

    res.json({
      success: true,
      data: {
        revenue: revenueAgg._sum.grandTotal || 0,
        orderCount: revenueAgg._count,
        averageOrderValue: Math.round(avgOrderValue * 100) / 100,
        recentSales: sales,
        topProducts: topProductsData,
        topCategories: categoryData,
      },
    });
  });

  public listCustomers = asyncHandler(async (req: Request, res: Response) => {
    const query = customerQuerySchema.parse(req.query);
    const { search, isActive, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) {
      where.OR = [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }
    if (isActive !== undefined) where.isActive = isActive;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.customer.findMany({
        where, skip, take: limit, orderBy: { [sortBy]: sortOrder },
        include: { _count: { select: { sales: true } } },
      }),
      prisma.customer.count({ where }),
    ]);

    const formatted = items.map((c) => ({ ...c, totalSales: c._count.sales, _count: undefined }));
    res.json({ success: true, data: formatted, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getCustomer = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const customer = await prisma.customer.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { sales: true } },
        sales: { where: { deletedAt: null }, orderBy: { createdAt: "desc" }, take: 20, include: { items: { include: { product: { select: { name: true } } } } } },
      },
    });
    if (!customer) throw new AppError("Customer not found", 404);
    res.json({ success: true, data: { ...customer, totalSales: customer._count.sales, _count: undefined } });
  });

  public createCustomer = asyncHandler(async (req: Request, res: Response) => {
    const data = createCustomerSchema.parse(req.body);
    const count = await prisma.customer.count();
    const code = `CUS-${String(count + 1).padStart(4, "0")}`;
    if (data.email) {
      const existing = await prisma.customer.findUnique({ where: { email: data.email } });
      if (existing && !existing.deletedAt) throw new AppError("Email already in use", 409);
    }
    const customer = await prisma.customer.create({ data: { ...data, code } });
    res.status(201).json({ success: true, data: customer });
  });

  public updateCustomer = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Customer not found", 404);
    const data = updateCustomerSchema.parse(req.body);
    if (data.email && data.email !== existing.email) {
      const dup = await prisma.customer.findUnique({ where: { email: data.email } });
      if (dup) throw new AppError("Email already in use", 409);
    }
    const customer = await prisma.customer.update({ where: { id }, data });
    res.json({ success: true, data: customer });
  });

  public deleteCustomer = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.customer.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Customer not found", 404);
    await prisma.customer.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Customer deleted successfully" });
  });

  public posSearchCustomers = asyncHandler(async (req: Request, res: Response) => {
    const { q } = req.query;
    if (!q || String(q).length < 1) throw new AppError("Search query is required", 400);
    const search = String(q);
    const customers = await prisma.customer.findMany({
      where: {
        deletedAt: null, isActive: true,
        OR: [
          { firstName: { contains: search } },
          { lastName: { contains: search } },
          { email: { contains: search } },
          { phone: { contains: search } },
        ],
      },
      take: 10,
      orderBy: { firstName: "asc" },
    });
    res.json({ success: true, data: customers });
  });

  public getSalesChart = asyncHandler(async (req: Request, res: Response) => {
    const query = storeDashboardQuerySchema.parse(req.query);
    const now = new Date();
    let startDate: Date;
    let groupFormat: string;
    switch (query.period) {
      case "today": {
        const d = new Date(now);
        d.setHours(0, 0, 0, 0);
        startDate = d;
        groupFormat = "%H";
        break;
      }
      case "week":
      case "month": {
        const d = new Date(now);
        d.setDate(d.getDate() - 30);
        startDate = d;
        groupFormat = "%Y-%m-%d";
        break;
      }
      case "year": {
        const d = new Date(now);
        d.setFullYear(d.getFullYear() - 1);
        startDate = d;
        groupFormat = "%Y-%m";
        break;
      }
    }

    const sales = await prisma.sale.findMany({
      where: { deletedAt: null, createdAt: { gte: startDate }, status: "COMPLETED" },
      select: { grandTotal: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    });

    res.json({ success: true, data: sales });
  });
}

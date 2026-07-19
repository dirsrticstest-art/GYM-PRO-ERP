import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config";
import {
  storeProductQuerySchema, customerRegisterSchema, customerLoginSchema,
  placeOrderSchema, createReviewSchema, updateProfileSchema,
  changePasswordSchema, shippingAddressSchema,
} from "../validators/ecommerceValidator";

function generateToken(customerId: string) {
  return jwt.sign({ customerId }, config.jwt.secret, { expiresIn: "7d" });
}

export class EcommerceController {
  // ─── PUBLIC: PRODUCTS ─────────────────────────
  public listProducts = asyncHandler(async (req: Request, res: Response) => {
    const query = storeProductQuerySchema.parse(req.query);
    const { search, categoryId, brandId, minPrice, maxPrice, rating, sortBy, sortOrder, page, limit } = query;
    const where: any = { deletedAt: null, isActive: true };
    if (search) where.OR = [{ name: { contains: search } }, { description: { contains: search } }];
    if (categoryId) where.categoryId = categoryId;
    if (brandId) where.brandId = brandId;
    if (minPrice || maxPrice) { where.price = {}; if (minPrice) where.price.gte = minPrice; if (maxPrice) where.price.lte = maxPrice; }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.product.findMany({ where, skip, take: limit, orderBy: { [sortBy === "rating" ? "name" : sortBy]: sortOrder }, include: { category: true, brand: true, reviews: { where: { isActive: true }, select: { rating: true } } } }),
      prisma.product.count({ where }),
    ]);
    const formatted = items.map((p) => {
      const avgRating = p.reviews.length > 0 ? Math.round((p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length) * 10) / 10 : 0;
      return { ...p, avgRating, reviewCount: p.reviews.length, reviews: undefined };
    });
    res.json({ success: true, data: formatted, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getProduct = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null, isActive: true },
      include: { category: true, brand: true, reviews: { where: { isActive: true }, include: { customer: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } } },
    });
    if (!product) throw new AppError("Product not found", 404);
    const avgRating = product.reviews.length > 0 ? Math.round((product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length) * 10) / 10 : 0;
    res.json({ success: true, data: { ...product, avgRating } });
  });

  public listCategories = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.productCategory.findMany({ where: { deletedAt: null, isActive: true }, include: { _count: { select: { products: { where: { deletedAt: null, isActive: true } } } } }, orderBy: { name: "asc" } });
    res.json({ success: true, data: items });
  });

  public listBrands = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.brand.findMany({ where: { deletedAt: null, isActive: true }, include: { _count: { select: { products: { where: { deletedAt: null, isActive: true } } } } }, orderBy: { name: "asc" } });
    res.json({ success: true, data: items });
  });

  // ─── PUBLIC: AUTH ─────────────────────────────
  public register = asyncHandler(async (req: Request, res: Response) => {
    const data = customerRegisterSchema.parse(req.body);
    const existing = await prisma.customer.findUnique({ where: { email: data.email } });
    if (existing) throw new AppError("Email already registered", 409);
    const count = await prisma.customer.count();
    const code = `CUS-${String(count + 1).padStart(4, "0")}`;
    const hashedPassword = await bcrypt.hash(data.password, 12);
    const customer = await prisma.customer.create({ data: { code, firstName: data.firstName, lastName: data.lastName, email: data.email, password: hashedPassword, phone: data.phone } });
    const token = generateToken(customer.id);
    res.status(201).json({ success: true, data: { customer: { id: customer.id, firstName: customer.firstName, lastName: customer.lastName, email: customer.email }, token } });
  });

  public login = asyncHandler(async (req: Request, res: Response) => {
    const data = customerLoginSchema.parse(req.body);
    const customer = await prisma.customer.findUnique({ where: { email: data.email } });
    if (!customer || !customer.password) throw new AppError("Invalid credentials", 401);
    const valid = await bcrypt.compare(data.password, customer.password);
    if (!valid) throw new AppError("Invalid credentials", 401);
    const token = generateToken(customer.id);
    res.json({ success: true, data: { customer: { id: customer.id, firstName: customer.firstName, lastName: customer.lastName, email: customer.email }, token } });
  });

  // ─── CUSTOMER: PROFILE ───────────────────────
  public getProfile = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const customer = await prisma.customer.findFirst({ where: { id: customerId, deletedAt: null }, include: { _count: { select: { orders: true, addresses: true, wishlistItems: true, reviews: true } } } });
    if (!customer) throw new AppError("Customer not found", 404);
    const { password, ...rest } = customer;
    res.json({ success: true, data: rest });
  });

  public updateProfile = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const data = updateProfileSchema.parse(req.body);
    const customer = await prisma.customer.update({ where: { id: customerId }, data });
    res.json({ success: true, data: customer });
  });

  public changePassword = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const data = changePasswordSchema.parse(req.body);
    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer || !customer.password) throw new AppError("Customer not found", 404);
    const valid = await bcrypt.compare(data.currentPassword, customer.password);
    if (!valid) throw new AppError("Current password is incorrect", 400);
    const hashedPassword = await bcrypt.hash(data.newPassword, 12);
    await prisma.customer.update({ where: { id: customerId }, data: { password: hashedPassword } });
    res.json({ success: true, message: "Password changed successfully" });
  });

  // ─── CART & ORDERS ────────────────────────────
  public placeOrder = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const data = placeOrderSchema.parse(req.body);

    for (const item of data.items) {
      const product = await prisma.product.findFirst({ where: { id: item.productId, deletedAt: null, isActive: true } });
      if (!product) throw new AppError(`Product not found: ${item.productId}`, 404);
      if (product.stock < item.quantity) throw new AppError(`Insufficient stock for ${product.name}`, 400);
    }

    const count = await prisma.order.count();
    const orderNo = `ORD-${String(count + 1).padStart(6, "0")}`;
    let subtotal = 0;
    const products = await prisma.product.findMany({ where: { id: { in: data.items.map((i) => i.productId) } } });
    const productMap = new Map(products.map((p) => [p.id, p]));
    const orderItems = data.items.map((item) => {
      const product = productMap.get(item.productId);
      const price = product?.price || 0;
      const total = item.quantity * price;
      subtotal += total;
      return { productId: item.productId, quantity: item.quantity, price, total };
    });
    const shippingCost = subtotal > 100 ? 0 : 10;
    const tax = Math.round(subtotal * 0.14 * 100) / 100;
    const grandTotal = Math.round((subtotal + tax + shippingCost) * 100) / 100;

    const order = await prisma.$transaction(async (tx) => {
      for (const item of data.items) {
        await tx.product.update({ where: { id: item.productId }, data: { stock: { decrement: item.quantity } } });
      }
      await tx.customer.update({ where: { id: customerId }, data: { totalSpent: { increment: grandTotal }, visitCount: { increment: 1 }, lastVisit: new Date() } });
      return tx.order.create({
        data: { orderNo, customerId, subtotal, tax, discount: 0, shippingCost, grandTotal, paymentMethod: data.paymentMethod, shippingAddress: `${data.shippingAddress.firstName} ${data.shippingAddress.lastName}, ${data.shippingAddress.address}, ${data.shippingAddress.city}`, notes: data.notes, items: { create: orderItems } },
        include: { items: { include: { product: { select: { name: true } } } } },
      });
    });

    res.status(201).json({ success: true, data: order });
  });

  public listOrders = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const { page = "1", limit = "20" } = req.query;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const [items, total] = await Promise.all([
      prisma.order.findMany({ where: { customerId, deletedAt: null }, skip: (p - 1) * l, take: l, orderBy: { createdAt: "desc" }, include: { items: { include: { product: { select: { name: true, image: true } } } } } }),
      prisma.order.count({ where: { customerId, deletedAt: null } }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  public getOrder = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const { id } = req.params;
    const order = await prisma.order.findFirst({ where: { id, customerId, deletedAt: null }, include: { items: { include: { product: { select: { name: true, sku: true, image: true, price: true } } } } } });
    if (!order) throw new AppError("Order not found", 404);
    res.json({ success: true, data: order });
  });

  // ─── REVIEWS ──────────────────────────────────
  public createReview = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const data = createReviewSchema.parse(req.body);
    const product = await prisma.product.findFirst({ where: { id: data.productId, deletedAt: null } });
    if (!product) throw new AppError("Product not found", 404);
    const hasOrdered = await prisma.orderItem.findFirst({ where: { productId: data.productId, order: { customerId } }, include: { order: true } });
    const review = await prisma.review.create({ data: { ...data, customerId, isVerified: !!hasOrdered } });
    res.status(201).json({ success: true, data: review });
  });

  // ─── WISHLIST ─────────────────────────────────
  public getWishlist = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const items = await prisma.wishlistItem.findMany({ where: { customerId }, include: { product: { include: { category: true, reviews: { where: { isActive: true }, select: { rating: true } } } } }, orderBy: { createdAt: "desc" } });
    res.json({ success: true, data: items });
  });

  public addToWishlist = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const { productId } = req.body;
    if (!productId) throw new AppError("Product ID required", 400);
    const item = await prisma.wishlistItem.upsert({ where: { customerId_productId: { customerId, productId } }, update: {}, create: { customerId, productId } });
    res.status(201).json({ success: true, data: item });
  });

  public removeFromWishlist = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const { productId } = req.params;
    await prisma.wishlistItem.deleteMany({ where: { customerId, productId } });
    res.json({ success: true, message: "Removed from wishlist" });
  });

  // ─── ADDRESSES ────────────────────────────────
  public listAddresses = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const items = await prisma.shippingAddress.findMany({ where: { customerId }, orderBy: { isDefault: "desc" } });
    res.json({ success: true, data: items });
  });

  public createAddress = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const data = shippingAddressSchema.parse(req.body);
    if (data.isDefault) await prisma.shippingAddress.updateMany({ where: { customerId }, data: { isDefault: false } });
    const address = await prisma.shippingAddress.create({ data: { ...data, customerId } });
    res.status(201).json({ success: true, data: address });
  });

  public updateAddress = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const { id } = req.params;
    const data = shippingAddressSchema.parse(req.body);
    const existing = await prisma.shippingAddress.findFirst({ where: { id, customerId } });
    if (!existing) throw new AppError("Address not found", 404);
    if (data.isDefault) await prisma.shippingAddress.updateMany({ where: { customerId, id: { not: id } }, data: { isDefault: false } });
    const address = await prisma.shippingAddress.update({ where: { id }, data });
    res.json({ success: true, data: address });
  });

  public deleteAddress = asyncHandler(async (req: Request, res: Response) => {
    const customerId = (req as any).customerId;
    const { id } = req.params;
    await prisma.shippingAddress.deleteMany({ where: { id, customerId } });
    res.json({ success: true, message: "Address deleted" });
  });
}

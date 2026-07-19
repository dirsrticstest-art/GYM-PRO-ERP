import { z } from "zod";

export const createWarehouseSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  code: z.string().min(1, "Code is required").max(50),
  branchId: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
  country: z.string().optional().default("US"),
  phone: z.string().optional().nullable(),
  email: z.string().optional().nullable(),
  managerId: z.string().optional().nullable(),
  capacity: z.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export const warehouseQuerySchema = z.object({
  search: z.string().optional(),
  branchId: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export const createZoneSchema = z.object({
  warehouseId: z.string().min(1, "Warehouse ID required"),
  name: z.string().min(1, "Name is required"),
  code: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  capacity: z.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateZoneSchema = createZoneSchema.partial();

export const createShelfSchema = z.object({
  zoneId: z.string().min(1, "Zone ID required"),
  name: z.string().min(1, "Name is required"),
  code: z.string().optional().nullable(),
  capacity: z.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateShelfSchema = createShelfSchema.partial();

export const inventoryQuerySchema = z.object({
  search: z.string().optional(),
  warehouseId: z.string().optional(),
  zoneId: z.string().optional(),
  branchId: z.string().optional(),
  lowStock: z.coerce.boolean().optional(),
  nearExpiry: z.coerce.boolean().optional(),
  expired: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("product.name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export const updateInventorySchema = z.object({
  minStock: z.number().int().min(0).optional(),
  maxStock: z.number().int().min(0).optional().nullable(),
  safetyStock: z.number().int().min(0).optional(),
  reorderPoint: z.number().int().min(0).optional(),
  averageCost: z.number().min(0).optional(),
  location: z.string().optional().nullable(),
  zoneId: z.string().optional().nullable(),
});

export const stockInSchema = z.object({
  productId: z.string().min(1, "Product ID required"),
  warehouseId: z.string().optional().nullable(),
  zoneId: z.string().optional().nullable(),
  quantity: z.number().int().positive("Quantity must be positive"),
  unitCost: z.number().min(0).optional().default(0),
  batchNo: z.string().optional().nullable(),
  serialNo: z.string().optional().nullable(),
  manufacturedAt: z.string().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const stockOutSchema = z.object({
  productId: z.string().min(1, "Product ID required"),
  warehouseId: z.string().optional().nullable(),
  zoneId: z.string().optional().nullable(),
  quantity: z.number().int().positive("Quantity must be positive"),
  reason: z.string().optional().default("MANUAL"),
  notes: z.string().optional().nullable(),
});

export const adjustStockSchema = z.object({
  productId: z.string().min(1, "Product ID required"),
  warehouseId: z.string().optional().nullable(),
  newQuantity: z.number().int().min(0, "Quantity cannot be negative"),
  reason: z.string().optional().default("ADJUSTMENT"),
  notes: z.string().optional().nullable(),
});

export const transferSchema = z.object({
  productId: z.string().min(1, "Product ID required"),
  quantity: z.number().int().positive("Quantity must be positive"),
  fromWarehouseId: z.string().optional().nullable(),
  toWarehouseId: z.string().optional().nullable(),
  fromBranchId: z.string().optional().nullable(),
  toBranchId: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const movementQuerySchema = z.object({
  productId: z.string().optional(),
  warehouseId: z.string().optional(),
  type: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const inventoryDashboardQuerySchema = z.object({
  period: z.enum(["today", "week", "month", "year"]).optional().default("month"),
});

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
export type CreateZoneInput = z.infer<typeof createZoneSchema>;
export type CreateShelfInput = z.infer<typeof createShelfSchema>;
export type StockInInput = z.infer<typeof stockInSchema>;
export type StockOutInput = z.infer<typeof stockOutSchema>;
export type AdjustStockInput = z.infer<typeof adjustStockSchema>;
export type TransferInput = z.infer<typeof transferSchema>;

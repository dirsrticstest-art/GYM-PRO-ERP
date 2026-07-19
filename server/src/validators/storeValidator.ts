import { z } from "zod";

export const productQuerySchema = z.object({
  search: z.string().optional(),
  categoryId: z.string().optional(),
  brandId: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  lowStock: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export const createProductSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  barcode: z.string().optional().nullable(),
  name: z.string().min(1, "Name is required").max(200),
  description: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  brandId: z.string().optional().nullable(),
  supplierId: z.string().optional().nullable(),
  price: z.number().positive("Price must be positive"),
  costPrice: z.number().positive().optional().nullable(),
  wholesalePrice: z.number().positive().optional().nullable(),
  stock: z.number().int().min(0).optional().default(0),
  minStock: z.number().int().min(0).optional().default(5),
  maxStock: z.number().int().positive().optional().nullable(),
  unit: z.string().optional().default("piece"),
  weight: z.number().positive().optional().nullable(),
  image: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
  isService: z.boolean().optional().default(false),
  taxRate: z.number().min(0).max(100).optional().default(0),
});

export const updateProductSchema = createProductSchema.partial();

export const createCategorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().nullable(),
  image: z.string().optional().nullable(),
  parentId: z.string().optional().nullable(),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createBrandSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional().nullable(),
  logo: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const updateBrandSchema = createBrandSchema.partial();

export const posCheckoutSchema = z.object({
  customerId: z.string().optional().nullable(),
  memberId: z.string().optional().nullable(),
  items: z.array(z.object({
    productId: z.string().min(1, "Product ID required"),
    quantity: z.number().int().positive("Quantity must be positive"),
    price: z.number().positive("Price must be positive"),
  })).min(1, "At least one item required"),
  payments: z.array(z.object({
    method: z.enum(["CASH", "VISA", "WALLET", "SPLIT"]),
    amount: z.number().positive("Amount must be positive"),
    reference: z.string().optional().nullable(),
  })).min(1, "At least one payment required"),
  discount: z.number().min(0).optional().default(0),
  couponCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const saleQuerySchema = z.object({
  search: z.string().optional(),
  customerId: z.string().optional(),
  memberId: z.string().optional(),
  status: z.string().optional(),
  paymentMethod: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const createCustomerSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export const customerQuerySchema = z.object({
  search: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const refundSchema = z.object({
  amount: z.number().positive("Refund amount must be positive"),
  reason: z.string().optional().nullable(),
});

export const storeDashboardQuerySchema = z.object({
  period: z.enum(["today", "week", "month", "year"]).optional().default("today"),
});

export type ProductQueryInput = z.infer<typeof productQuerySchema>;
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type PosCheckoutInput = z.infer<typeof posCheckoutSchema>;
export type SaleQueryInput = z.infer<typeof saleQuerySchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CustomerQueryInput = z.infer<typeof customerQuerySchema>;
export type RefundInput = z.infer<typeof refundSchema>;

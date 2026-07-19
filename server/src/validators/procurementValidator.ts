import { z } from "zod";

export const createSupplierSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  code: z.string().min(1, "Code is required").max(50),
  contactName: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  website: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  state: z.string().optional().nullable(),
  zipCode: z.string().optional().nullable(),
  country: z.string().optional().default("US"),
  taxId: z.string().optional().nullable(),
  commercialRegister: z.string().optional().nullable(),
  category: z.string().optional().nullable(),
  rating: z.number().int().min(0).max(5).optional().default(0),
  paymentTerms: z.string().optional().nullable(),
  creditLimit: z.number().min(0).optional().default(0),
  bankName: z.string().optional().nullable(),
  bankAccount: z.string().optional().nullable(),
  bankIban: z.string().optional().nullable(),
  tags: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
  notes: z.string().optional().nullable(),
});

export const updateSupplierSchema = createSupplierSchema.partial();

export const supplierQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  isActive: z.coerce.boolean().optional(),
  blacklisted: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

export const createContactSchema = z.object({
  supplierId: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().optional().nullable(),
  position: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  mobile: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  isPrimary: z.boolean().optional().default(false),
  notes: z.string().optional().nullable(),
});

export const updateContactSchema = createContactSchema.partial();

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().min(1, "Supplier is required"),
  warehouseId: z.string().optional().nullable(),
  expectedAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive("Quantity must be positive"),
    unitCost: z.number().min(0, "Cost must be positive"),
    discount: z.number().min(0).optional().default(0),
    tax: z.number().min(0).optional().default(0),
    batchNo: z.string().optional().nullable(),
    expiryDate: z.string().optional().nullable(),
    warehouseId: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
  })).min(1, "At least one item required"),
});

export const updatePurchaseOrderSchema = z.object({
  supplierId: z.string().optional(),
  warehouseId: z.string().optional().nullable(),
  expectedAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(z.object({
    id: z.string().optional(),
    productId: z.string().min(1),
    quantity: z.number().int().positive(),
    unitCost: z.number().min(0),
    discount: z.number().min(0).optional().default(0),
    tax: z.number().min(0).optional().default(0),
    batchNo: z.string().optional().nullable(),
    expiryDate: z.string().optional().nullable(),
    warehouseId: z.string().optional().nullable(),
    notes: z.string().optional().nullable(),
  })).optional(),
});

export const purchaseOrderQuerySchema = z.object({
  search: z.string().optional(),
  supplierId: z.string().optional(),
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const receiveItemsSchema = z.object({
  items: z.array(z.object({
    itemId: z.string().min(1),
    receivedQty: z.number().int().min(0),
    batchNo: z.string().optional().nullable(),
    expiryDate: z.string().optional().nullable(),
  })),
});

export const approveOrderSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
  rejectionReason: z.string().optional().nullable(),
});

export const createPaymentSchema = z.object({
  purchaseOrderId: z.string().optional().nullable(),
  supplierId: z.string().min(1),
  amount: z.number().positive("Amount must be positive"),
  method: z.enum(["CASH", "BANK_TRANSFER", "VISA", "CREDIT", "INSTALLMENT"]).optional().default("BANK_TRANSFER"),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const createPurchaseReturnSchema = z.object({
  purchaseOrderId: z.string().min(1),
  reason: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive(),
    unitCost: z.number().min(0),
    reason: z.string().optional().nullable(),
  })).min(1),
});

export const procurementDashboardQuerySchema = z.object({
  period: z.enum(["month", "quarter", "year"]).optional().default("month"),
});

export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type UpdateSupplierInput = z.infer<typeof updateSupplierSchema>;
export type CreatePurchaseOrderInput = z.infer<typeof createPurchaseOrderSchema>;
export type ReceiveItemsInput = z.infer<typeof receiveItemsSchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type CreatePurchaseReturnInput = z.infer<typeof createPurchaseReturnSchema>;

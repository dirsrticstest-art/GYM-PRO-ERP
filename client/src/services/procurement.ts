import { api } from "./api";

export interface Supplier {
  id: string; code: string; name: string; contactName?: string; email?: string; phone?: string;
  mobile?: string; website?: string; address?: string; city?: string; state?: string; country: string;
  taxId?: string; commercialRegister?: string; category?: string; rating: number;
  paymentTerms?: string; creditLimit: number; balance: number;
  bankName?: string; bankAccount?: string; bankIban?: string; tags?: string;
  blacklisted: boolean; isActive: boolean; notes?: string;
  contacts?: SupplierContact[];
  orderCount?: number; productCount?: number;
  purchaseOrders?: any[];
}

export interface SupplierContact {
  id: string; supplierId: string; firstName: string; lastName?: string;
  position?: string; phone?: string; mobile?: string; email?: string;
  isPrimary: boolean; notes?: string;
}

export interface PurchaseOrder {
  id: string; orderNo: string; supplierId: string; userId?: string; warehouseId?: string;
  status: string; subtotal: number; tax: number; discount: number; total: number;
  paidAmount: number; paymentStatus: string; notes?: string;
  orderedAt: string; expectedAt?: string; receivedAt?: string; approvedAt?: string;
  supplier: { id: string; name: string; code: string };
  warehouse?: { id: string; name: string; code: string };
  items: PurchaseItem[];
  payments?: any[];
  returns?: any[];
  _count?: { items: number };
}

export interface PurchaseItem {
  id: string; purchaseOrderId: string; productId: string; quantity: number;
  receivedQty: number; unitCost: number; discount: number; tax: number; total: number;
  batchNo?: string; expiryDate?: string; warehouseId?: string; notes?: string;
  product: { id: string; name: string; sku: string; unit: string };
  warehouse?: { name: string };
}

export interface SupplierPayment {
  id: string; purchaseOrderId?: string; supplierId: string; amount: number;
  method: string; reference?: string; notes?: string; paidAt: string;
  purchaseOrder?: { orderNo: string };
}

export interface PurchaseReturn {
  id: string; returnNo: string; purchaseOrderId: string; supplierId: string;
  reason?: string; total: number; status: string; notes?: string;
  supplier?: { name: string };
  purchaseOrder?: { orderNo: string };
}

export interface ProcurementDashboard {
  totalSuppliers: number; activeSuppliers: number;
  pendingOrders: number; receivingOrders: number; completedOrders: number;
  periodPurchases: number; periodOrderCount: number;
  recentOrders: any[];
}

export const procurementService = {
  getDashboard() {
    return api.get("/procurement/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: ProcurementDashboard }>;
  },

  listSuppliers(params?: { search?: string; category?: string; isActive?: boolean; page?: number; limit?: number }) {
    return api.get("/procurement/suppliers", { params }).then((r) => r.data) as Promise<{ success: boolean; data: Supplier[]; pagination: any }>;
  },
  getSupplier(id: string) {
    return api.get(`/procurement/suppliers/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: Supplier }>;
  },
  createSupplier(input: Partial<Supplier>) {
    return api.post("/procurement/suppliers", input).then((r) => r.data) as Promise<{ success: boolean; data: Supplier }>;
  },
  updateSupplier(id: string, input: Partial<Supplier>) {
    return api.put(`/procurement/suppliers/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: Supplier }>;
  },
  deleteSupplier(id: string) {
    return api.delete(`/procurement/suppliers/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  createContact(input: Partial<SupplierContact>) {
    return api.post("/procurement/contacts", input).then((r) => r.data) as Promise<{ success: boolean; data: SupplierContact }>;
  },
  updateContact(id: string, input: Partial<SupplierContact>) {
    return api.put(`/procurement/contacts/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: SupplierContact }>;
  },
  deleteContact(id: string) {
    return api.delete(`/procurement/contacts/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  listOrders(params?: { search?: string; supplierId?: string; status?: string; paymentStatus?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number }) {
    return api.get("/procurement/orders", { params }).then((r) => r.data) as Promise<{ success: boolean; data: PurchaseOrder[]; pagination: any }>;
  },
  getOrder(id: string) {
    return api.get(`/procurement/orders/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: PurchaseOrder }>;
  },
  createOrder(input: any) {
    return api.post("/procurement/orders", input).then((r) => r.data) as Promise<{ success: boolean; data: PurchaseOrder }>;
  },
  updateOrder(id: string, input: any) {
    return api.put(`/procurement/orders/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: PurchaseOrder }>;
  },
  deleteOrder(id: string) {
    return api.delete(`/procurement/orders/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  approveOrder(id: string, input: { status: string; rejectionReason?: string }) {
    return api.put(`/procurement/orders/${id}/approve`, input).then((r) => r.data) as Promise<{ success: boolean; data: any; message: string }>;
  },
  receiveItems(id: string, input: { items: { itemId: string; receivedQty: number; batchNo?: string; expiryDate?: string }[] }) {
    return api.put(`/procurement/orders/${id}/receive`, input).then((r) => r.data) as Promise<{ success: boolean; data: any; message: string }>;
  },

  listReturns(params?: { page?: number; limit?: number }) {
    return api.get("/procurement/returns", { params }).then((r) => r.data) as Promise<{ success: boolean; data: PurchaseReturn[]; pagination: any }>;
  },
  createReturn(input: any) {
    return api.post("/procurement/returns", input).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  listPayments(params?: { supplierId?: string; page?: number; limit?: number }) {
    return api.get("/procurement/payments", { params }).then((r) => r.data) as Promise<{ success: boolean; data: SupplierPayment[]; pagination: any }>;
  },
  createPayment(input: any) {
    return api.post("/procurement/payments", input).then((r) => r.data) as Promise<{ success: boolean; data: SupplierPayment }>;
  },
};

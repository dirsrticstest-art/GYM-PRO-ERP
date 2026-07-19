import { api } from "./api";

export interface ProductItem {
  id: string;
  sku: string;
  barcode?: string;
  name: string;
  description?: string;
  categoryId?: string;
  brandId?: string;
  supplierId?: string;
  price: number;
  costPrice?: number;
  wholesalePrice?: number;
  stock: number;
  minStock: number;
  maxStock?: number;
  unit: string;
  weight?: number;
  image?: string;
  isActive: boolean;
  isService: boolean;
  taxRate: number;
  category?: { id: string; name: string };
  brand?: { id: string; name: string };
}

export interface ProductCategory {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  sortOrder: number;
  isActive: boolean;
  _count?: { products: number };
  children?: ProductCategory[];
}

export interface Brand {
  id: string;
  name: string;
  description?: string;
  logo?: string;
  website?: string;
  isActive: boolean;
  _count?: { products: number };
}

export interface CartItem {
  productId: string;
  product: ProductItem;
  quantity: number;
  price: number;
}

export interface SaleItem {
  id: string;
  saleId: string;
  productId: string;
  quantity: number;
  price: number;
  total: number;
  product: { id: string; name: string; sku: string; image?: string };
}

export interface SalePayment {
  id: string;
  saleId: string;
  amount: number;
  method: string;
  reference?: string;
  status: string;
}

export interface SaleSummary {
  id: string;
  invoiceNo: string;
  customerId?: string;
  memberId?: string;
  subtotal: number;
  tax: number;
  discount: number;
  grandTotal: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
  customer?: { id: string; firstName: string; lastName: string };
  items: SaleItem[];
  payments: SalePayment[];
}

export interface CustomerItem {
  id: string;
  code: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  notes?: string;
  totalSpent: number;
  visitCount: number;
  lastVisit?: string;
  isActive: boolean;
  totalSales?: number;
  sales?: SaleSummary[];
}

export interface StoreDashboard {
  revenue: number;
  orderCount: number;
  averageOrderValue: number;
  recentSales: SaleSummary[];
  topProducts: { productId: string; name: string; sku: string; quantity: number; total: number }[];
  topCategories: { categoryId: string; name: string; count: number }[];
}

export const storeService = {
  getDashboard(params?: { period?: string }) {
    return api.get("/store/dashboard", { params }).then((r) => r.data) as Promise<{ success: boolean; data: StoreDashboard }>;
  },
  getSalesChart(params?: { period?: string }) {
    return api.get("/store/sales-chart", { params }).then((r) => r.data) as Promise<{ success: boolean; data: { grandTotal: number; createdAt: string }[] }>;
  },

  listProducts(params?: { search?: string; categoryId?: string; brandId?: string; isActive?: boolean; lowStock?: boolean; page?: number; limit?: number; sortBy?: string; sortOrder?: string }) {
    return api.get("/store/products", { params }).then((r) => r.data) as Promise<{ success: boolean; data: ProductItem[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  getProduct(id: string) {
    return api.get(`/store/products/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: ProductItem }>;
  },
  createProduct(input: Partial<ProductItem>) {
    return api.post("/store/products", input).then((r) => r.data) as Promise<{ success: boolean; data: ProductItem }>;
  },
  updateProduct(id: string, input: Partial<ProductItem>) {
    return api.put(`/store/products/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: ProductItem }>;
  },
  deleteProduct(id: string) {
    return api.delete(`/store/products/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  searchProducts(q: string) {
    return api.get("/store/products/search", { params: { q } }).then((r) => r.data) as Promise<{ success: boolean; data: ProductItem[] }>;
  },

  listCategories() {
    return api.get("/store/categories").then((r) => r.data) as Promise<{ success: boolean; data: ProductCategory[] }>;
  },
  createCategory(input: { name: string; description?: string; parentId?: string; sortOrder?: number }) {
    return api.post("/store/categories", input).then((r) => r.data) as Promise<{ success: boolean; data: ProductCategory }>;
  },
  updateCategory(id: string, input: Partial<ProductCategory>) {
    return api.put(`/store/categories/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: ProductCategory }>;
  },
  deleteCategory(id: string) {
    return api.delete(`/store/categories/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  listBrands() {
    return api.get("/store/brands").then((r) => r.data) as Promise<{ success: boolean; data: Brand[] }>;
  },
  createBrand(input: { name: string; description?: string; logo?: string; website?: string }) {
    return api.post("/store/brands", input).then((r) => r.data) as Promise<{ success: boolean; data: Brand }>;
  },
  updateBrand(id: string, input: Partial<Brand>) {
    return api.put(`/store/brands/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: Brand }>;
  },
  deleteBrand(id: string) {
    return api.delete(`/store/brands/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  checkout(input: {
    customerId?: string;
    memberId?: string;
    items: { productId: string; quantity: number; price: number }[];
    payments: { method: string; amount: number; reference?: string }[];
    discount?: number;
    couponCode?: string;
    notes?: string;
  }) {
    return api.post("/store/checkout", input).then((r) => r.data) as Promise<{ success: boolean; data: SaleSummary }>;
  },

  listSales(params?: { search?: string; customerId?: string; memberId?: string; status?: string; paymentMethod?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number; sortBy?: string; sortOrder?: string }) {
    return api.get("/store/sales", { params }).then((r) => r.data) as Promise<{ success: boolean; data: SaleSummary[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  getSale(id: string) {
    return api.get(`/store/sales/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: SaleSummary }>;
  },
  refundSale(id: string, input: { amount: number; reason?: string }) {
    return api.post(`/store/sales/${id}/refund`, input).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  listCustomers(params?: { search?: string; isActive?: boolean; page?: number; limit?: number }) {
    return api.get("/store/customers", { params }).then((r) => r.data) as Promise<{ success: boolean; data: CustomerItem[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  getCustomer(id: string) {
    return api.get(`/store/customers/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: CustomerItem }>;
  },
  createCustomer(input: { firstName: string; lastName: string; email?: string; phone?: string; address?: string; city?: string; notes?: string }) {
    return api.post("/store/customers", input).then((r) => r.data) as Promise<{ success: boolean; data: CustomerItem }>;
  },
  updateCustomer(id: string, input: Partial<CustomerItem>) {
    return api.put(`/store/customers/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: CustomerItem }>;
  },
  deleteCustomer(id: string) {
    return api.delete(`/store/customers/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  searchCustomers(q: string) {
    return api.get("/store/customers/search", { params: { q } }).then((r) => r.data) as Promise<{ success: boolean; data: CustomerItem[] }>;
  },
};

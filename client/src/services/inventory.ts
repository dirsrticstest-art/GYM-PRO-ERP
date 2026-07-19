import { api } from "./api";

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  branchId?: string;
  description?: string;
  address?: string;
  city?: string;
  capacity: number;
  usedCapacity: number;
  isActive: boolean;
  branch?: { id: string; name: string; code: string };
  zones?: WarehouseZone[];
  zoneCount?: number;
  productCount?: number;
}

export interface WarehouseZone {
  id: string;
  warehouseId: string;
  name: string;
  code?: string;
  description?: string;
  capacity: number;
  isActive: boolean;
  shelves?: WarehouseShelf[];
}

export interface WarehouseShelf {
  id: string;
  zoneId: string;
  name: string;
  code?: string;
  capacity: number;
  isActive: boolean;
}

export interface InventoryItem {
  id: string;
  productId: string;
  warehouseId?: string;
  zoneId?: string;
  branchId?: string;
  quantity: number;
  reservedQty: number;
  incomingQty: number;
  outgoingQty: number;
  minStock: number;
  maxStock?: number;
  safetyStock: number;
  reorderPoint: number;
  averageCost: number;
  location?: string;
  batchNo?: string;
  expiryDate?: string;
  product: { id: string; name: string; sku: string; barcode?: string; price: number; costPrice?: number; image?: string; unit: string; isActive: boolean };
  warehouse?: { id: string; name: string; code: string };
  zone?: { id: string; name: string };
  batches?: InventoryBatch[];
}

export interface InventoryBatch {
  id: string;
  inventoryId: string;
  batchNo?: string;
  serialNo?: string;
  quantity: number;
  unitCost: number;
  manufacturedAt?: string;
  expiresAt?: string;
  isExpired: boolean;
}

export interface StockMovement {
  id: string;
  productId: string;
  warehouseId?: string;
  type: string;
  quantity: number;
  beforeQty: number;
  afterQty: number;
  reference?: string;
  notes?: string;
  createdAt: string;
  product: { id: string; name: string; sku: string };
  warehouse?: { id: string; name: string };
}

export interface InventoryTransfer {
  id: string;
  transferNo: string;
  productId: string;
  quantity: number;
  status: string;
  notes?: string;
  createdAt: string;
  fromWarehouse?: { id: string; name: string; code: string };
  toWarehouse?: { id: string; name: string; code: string };
}

export interface InventoryDashboard {
  totalProducts: number;
  totalWarehouses: number;
  lowStockCount: number;
  outOfStock: number;
  nearExpiry: number;
  expired: number;
  totalValue: number;
  recentMovements: StockMovement[];
}

export const inventoryService = {
  getDashboard() {
    return api.get("/inventory/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: InventoryDashboard }>;
  },

  listWarehouses(params?: { search?: string; branchId?: string; isActive?: boolean; page?: number; limit?: number }) {
    return api.get("/inventory/warehouses", { params }).then((r) => r.data) as Promise<{ success: boolean; data: Warehouse[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  getWarehouse(id: string) {
    return api.get(`/inventory/warehouses/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: Warehouse }>;
  },
  createWarehouse(input: { name: string; code: string; branchId?: string; description?: string; address?: string; city?: string; capacity?: number }) {
    return api.post("/inventory/warehouses", input).then((r) => r.data) as Promise<{ success: boolean; data: Warehouse }>;
  },
  updateWarehouse(id: string, input: Partial<Warehouse>) {
    return api.put(`/inventory/warehouses/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: Warehouse }>;
  },
  deleteWarehouse(id: string) {
    return api.delete(`/inventory/warehouses/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  createZone(input: { warehouseId: string; name: string; code?: string; description?: string; capacity?: number }) {
    return api.post("/inventory/zones", input).then((r) => r.data) as Promise<{ success: boolean; data: WarehouseZone }>;
  },
  updateZone(id: string, input: Partial<WarehouseZone>) {
    return api.put(`/inventory/zones/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: WarehouseZone }>;
  },
  deleteZone(id: string) {
    return api.delete(`/inventory/zones/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  createShelf(input: { zoneId: string; name: string; code?: string; capacity?: number }) {
    return api.post("/inventory/shelves", input).then((r) => r.data) as Promise<{ success: boolean; data: WarehouseShelf }>;
  },
  updateShelf(id: string, input: Partial<WarehouseShelf>) {
    return api.put(`/inventory/shelves/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: WarehouseShelf }>;
  },
  deleteShelf(id: string) {
    return api.delete(`/inventory/shelves/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  listInventory(params?: { search?: string; warehouseId?: string; zoneId?: string; lowStock?: boolean; nearExpiry?: boolean; expired?: boolean; page?: number; limit?: number }) {
    return api.get("/inventory/items", { params }).then((r) => r.data) as Promise<{ success: boolean; data: InventoryItem[]; meta?: { totalValue: number }; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  getInventory(id: string) {
    return api.get(`/inventory/items/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: InventoryItem }>;
  },
  updateInventory(id: string, input: { minStock?: number; safetyStock?: number; reorderPoint?: number; averageCost?: number; zoneId?: string }) {
    return api.put(`/inventory/items/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: InventoryItem }>;
  },

  stockIn(input: { productId: string; warehouseId?: string; zoneId?: string; quantity: number; unitCost?: number; batchNo?: string; serialNo?: string; manufacturedAt?: string; expiresAt?: string; notes?: string }) {
    return api.post("/inventory/stock-in", input).then((r) => r.data) as Promise<{ success: boolean; data: InventoryItem; message: string }>;
  },
  stockOut(input: { productId: string; warehouseId?: string; quantity: number; reason?: string; notes?: string }) {
    return api.post("/inventory/stock-out", input).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  adjustStock(input: { productId: string; warehouseId?: string; newQuantity: number; reason?: string; notes?: string }) {
    return api.post("/inventory/adjust", input).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  listTransfers(params?: { status?: string; page?: number; limit?: number }) {
    return api.get("/inventory/transfers", { params }).then((r) => r.data) as Promise<{ success: boolean; data: InventoryTransfer[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  createTransfer(input: { productId: string; quantity: number; fromWarehouseId?: string; toWarehouseId?: string; notes?: string }) {
    return api.post("/inventory/transfers", input).then((r) => r.data) as Promise<{ success: boolean; data: InventoryTransfer }>;
  },
  getTransfer(id: string) {
    return api.get(`/inventory/transfers/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: InventoryTransfer }>;
  },

  listMovements(params?: { productId?: string; warehouseId?: string; type?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number }) {
    return api.get("/inventory/movements", { params }).then((r) => r.data) as Promise<{ success: boolean; data: StockMovement[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
};

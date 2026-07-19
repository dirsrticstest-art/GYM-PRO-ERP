import { api } from "./api";

export interface DashboardSummary {
  members: {
    total: number;
    active: number;
    newToday: number;
    newThisMonth: number;
    byStatus: { status: string; count: number }[];
  };
  revenue: {
    total: number;
    totalExpenses: number;
    netProfit: number;
    thisMonth: number;
    monthExpenses: number;
  };
  sales: {
    total: number;
    today: number;
    thisMonth: number;
  };
  products: {
    total: number;
    lowStock: number;
    byCategory: { category: string; count: number }[];
  };
  attendance: {
    total: number;
    today: number;
  };
}

export interface RevenueChartPoint {
  month: string;
  revenue: number;
  expenses: number;
  profit: number;
}

export interface AttendanceChartPoint {
  date: string;
  checkIns: number;
}

export interface ActivityItem {
  type: string;
  description: string;
  timestamp: string;
  meta?: string;
}

export interface TopProduct {
  productId: string;
  name: string;
  sku: string;
  sold: number;
  revenue: number;
}

export interface UpcomingRenewal {
  id: string;
  memberName: string;
  plan: string;
  amount: number;
  endDate: string;
  daysLeft: number;
}

export interface InventoryAlert {
  id: string;
  name: string;
  sku: string;
  stock: number;
  minStock: number;
}

export const dashboardService = {
  async getSummary() {
    const { data } = await api.get("/dashboard/summary");
    return data;
  },

  async getRevenueChart(months: number = 12) {
    const { data } = await api.get(`/dashboard/revenue-chart?months=${months}`);
    return data;
  },

  async getAttendanceChart() {
    const { data } = await api.get("/dashboard/attendance-chart");
    return data;
  },

  async getRecentActivities() {
    const { data } = await api.get("/dashboard/recent-activities");
    return data;
  },

  async getTopProducts() {
    const { data } = await api.get("/dashboard/top-products");
    return data;
  },

  async getUpcomingRenewals() {
    const { data } = await api.get("/dashboard/upcoming-renewals");
    return data;
  },

  async getInventoryAlerts() {
    const { data } = await api.get("/dashboard/inventory-alerts");
    return data;
  },
};

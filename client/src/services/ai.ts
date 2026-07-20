import { api } from "./api";

export interface AIDashboard {
  healthScore: number;
  period: { month: number; lastMonth: number; growth: number };
  members: { total: number; active: number; retentionRate: number };
  attendance: { monthTotal: number; peakHours: { hour: number; count: number }[] };
  inventory: { lowStock: number; totalProducts: number };
  expiringMemberships: number;
  churnRiskMembers: { id: string; firstName: string; lastName: string; lastVisit: string }[];
  topProducts: { productId: string; name: string; quantity: number; total: number }[];
  revenueForecast: { date: string; predicted: number }[];
  recommendations: { type: string; priority: string; message: string }[];
}

export interface MembershipPrediction {
  membershipId: string;
  member: any;
  plan: any;
  endDate: string;
  daysUntilExpiry: number;
  renewalProbability: number;
  predictedAction: string;
}

export interface InventoryForecast {
  productId: string; name: string; sku: string; currentStock: number;
  monthlySold: number; dailyRate: number; daysUntilOutOfStock: number;
  suggestedReorderQty: number; movement: string; needsReorder: boolean;
}

export interface ChurnAnalysis {
  memberId: string; firstName: string; lastName: string;
  churnScore: number; churnRisk: string; suggestedAction: string;
}

export interface SmartRecommendations {
  recommendations: { type: string; priority: string; title: string; description: string; impact: string }[];
  crossSellSuggestions: { product: string; price: number; suggestedBundle: string }[];
  upgradeSuggestions: { from: string; to: string; benefit: string; priceDiff: string }[];
}

export const aiService = {
  getDashboard() { return api.get("/ai/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: AIDashboard }>; },
  getMembershipPredictions() { return api.get("/ai/membership-predictions").then((r) => r.data) as Promise<{ success: boolean; data: MembershipPrediction[] }>; },
  getInventoryForecast() { return api.get("/ai/inventory-forecast").then((r) => r.data) as Promise<{ success: boolean; data: InventoryForecast[] }>; },
  getChurnAnalysis() { return api.get("/ai/churn-analysis").then((r) => r.data) as Promise<{ success: boolean; data: ChurnAnalysis[]; summary: any }>; },
  getRecommendations() { return api.get("/ai/recommendations").then((r) => r.data) as Promise<{ success: boolean; data: SmartRecommendations }>; },
};

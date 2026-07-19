import { api } from "./api";

export interface PlanItem {
  id: string; name: string; description: string | null; durationDays: number;
  price: number; discountPrice: number | null; maxMembers: number | null;
  isActive: boolean; features: string | null; activeMembers: number;
  createdAt: string; updatedAt: string;
}

export interface MembershipItem {
  id: string; memberId: string; planId: string; startDate: string; endDate: string;
  status: string; paymentStatus: string; amountPaid: number; discount: number;
  tax: number; totalAmount: number; frozenAt: string | null; frozenUntil: string | null;
  couponCode: string | null; couponDiscount: number; notes: string | null;
  remainingDays: number; isExpired: boolean;
  member: { id: string; memberId: string; firstName: string; lastName: string; email: string | null; phone: string; avatar: string | null };
  plan: { id: string; name: string; durationDays: number; price: number };
  payments: { amount: number; paidAt: string; status: string }[];
}

export interface MembershipDetail extends MembershipItem {
  previousMembership: { id: string; plan: { name: string } } | null;
}

export interface PaymentRecord {
  id: string; membershipId: string; memberId: string; amount: number;
  method: string; reference: string | null; transactionId: string | null;
  status: string; paidAt: string; notes: string | null; createdAt: string;
  membership?: { id: string; plan: { name: string } };
}

export interface CouponItem {
  id: string; code: string; description: string | null;
  type: string; value: number; minPurchase: number; maxDiscount: number | null;
  usageLimit: number | null; usedCount: number; isActive: boolean;
  startsAt: string; expiresAt: string | null; createdAt: string;
}

export const membershipsService = {
  // Plans
  listPlans(includeInactive = false) {
    return api.get("/memberships/plans", { params: { includeInactive } }).then((r) => r.data) as Promise<{ success: boolean; data: PlanItem[] }>;
  },
  getPlan(id: string) {
    return api.get(`/memberships/plans/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: PlanItem }>;
  },
  createPlan(input: { name: string; description?: string; durationDays: number; price: number; discountPrice?: number; maxMembers?: number; features?: string; isActive?: boolean }) {
    return api.post("/memberships/plans", input).then((r) => r.data) as Promise<{ success: boolean; data: PlanItem }>;
  },
  updatePlan(id: string, input: Partial<PlanItem>) {
    return api.put(`/memberships/plans/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: PlanItem }>;
  },
  archivePlan(id: string) {
    return api.delete(`/memberships/plans/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  // Memberships
  list(params?: { search?: string; status?: string; planId?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number }) {
    return api.get("/memberships", { params }).then((r) => r.data) as Promise<{
      success: boolean; data: MembershipItem[]; pagination: { page: number; limit: number; total: number; totalPages: number }
    }>;
  },
  getById(id: string) {
    return api.get(`/memberships/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: MembershipDetail }>;
  },
  create(input: { memberId: string; planId: string; startDate?: string; endDate?: string; amountPaid?: number; discount?: number; tax?: number; totalAmount: number; paymentMethod?: string; couponCode?: string; notes?: string }) {
    return api.post("/memberships", input).then((r) => r.data) as Promise<{ success: boolean; data: MembershipItem }>;
  },
  update(id: string, input: Partial<MembershipItem>) {
    return api.put(`/memberships/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: MembershipItem }>;
  },
  delete(id: string) {
    return api.delete(`/memberships/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },

  // Actions
  renew(id: string, input: { planId: string; startDate?: string; amountPaid?: number; discount?: number; totalAmount: number; paymentMethod?: string; couponCode?: string; notes?: string }) {
    return api.post(`/memberships/${id}/renew`, input).then((r) => r.data) as Promise<{ success: boolean; data: MembershipItem; message: string }>;
  },
  freeze(id: string, input: { frozenDays: number; reason?: string }) {
    return api.post(`/memberships/${id}/freeze`, input).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  unfreeze(id: string) {
    return api.post(`/memberships/${id}/unfreeze`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  cancel(id: string, reason?: string) {
    return api.post(`/memberships/${id}/cancel`, { reason }).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  upgrade(id: string, input: { newPlanId: string; amountPaid?: number; paymentMethod?: string; notes?: string }) {
    return api.post(`/memberships/${id}/upgrade`, input).then((r) => r.data) as Promise<{ success: boolean; data: MembershipItem; message: string }>;
  },
  downgrade(id: string, input: { newPlanId: string; notes?: string }) {
    return api.post(`/memberships/${id}/downgrade`, input).then((r) => r.data) as Promise<{ success: boolean; data: MembershipItem; message: string }>;
  },

  // Payments
  listPayments(membershipId: string) {
    return api.get(`/memberships/${membershipId}/payments`).then((r) => r.data) as Promise<{ success: boolean; data: PaymentRecord[] }>;
  },
  addPayment(membershipId: string, input: { amount: number; method?: string; reference?: string; notes?: string }) {
    return api.post(`/memberships/${membershipId}/payments`, input).then((r) => r.data) as Promise<{ success: boolean; data: PaymentRecord }>;
  },

  // Coupons
  listCoupons() {
    return api.get("/memberships/coupons/list").then((r) => r.data) as Promise<{ success: boolean; data: CouponItem[] }>;
  },
  createCoupon(input: { code: string; description?: string; type?: string; value: number; minPurchase?: number; maxDiscount?: number; usageLimit?: number; isActive?: boolean; startsAt?: string; expiresAt?: string }) {
    return api.post("/memberships/coupons", input).then((r) => r.data) as Promise<{ success: boolean; data: CouponItem }>;
  },
  updateCoupon(id: string, input: Partial<CouponItem>) {
    return api.put(`/memberships/coupons/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: CouponItem }>;
  },
  deleteCoupon(id: string) {
    return api.delete(`/memberships/coupons/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  validateCoupon(code: string, amount?: number) {
    return api.get("/memberships/coupons/validate", { params: { code, amount } }).then((r) => r.data) as Promise<{ success: boolean; data: CouponItem & { calculatedDiscount: number } }>;
  },
};

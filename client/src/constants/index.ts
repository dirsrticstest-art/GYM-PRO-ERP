export const APP_NAME = "GymERP Pro";
export const APP_VERSION = "1.0.0";

export const ROLES = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  MANAGER: "MANAGER",
  TRAINER: "TRAINER",
  STAFF: "STAFF",
} as const;

export const MEMBER_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  FROZEN: "FROZEN",
  EXPIRED: "EXPIRED",
} as const;

export const PAYMENT_METHODS = {
  CASH: "CASH",
  CREDIT_CARD: "CREDIT_CARD",
  DEBIT_CARD: "DEBIT_CARD",
  BANK_TRANSFER: "BANK_TRANSFER",
  MOBILE_PAYMENT: "MOBILE_PAYMENT",
  OTHER: "OTHER",
} as const;

export const SALE_STATUS = {
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
  REFUNDED: "REFUNDED",
  CANCELLED: "CANCELLED",
} as const;

export const PRODUCT_CATEGORIES = {
  SUPPLEMENTS: "Supplements",
  PROTEIN: "Protein",
  VITAMINS: "Vitamins",
  WEARABLES: "Wearables",
  EQUIPMENT: "Equipment",
  ACCESSORIES: "Accessories",
  APPAREL: "Apparel",
  OTHER: "Other",
} as const;

export const ROUTES = {
  DASHBOARD: "/",
  MEMBERS: "/members",
  MEMBERSHIPS: "/memberships",
  ATTENDANCE: "/attendance",
  WORKOUTS: "/workouts",
  STORE: "/store",
  PRODUCTS: "/products",
  SALES: "/sales",
  REPORTS: "/reports",
  SETTINGS: "/settings",
} as const;

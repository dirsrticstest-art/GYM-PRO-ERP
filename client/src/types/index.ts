export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  avatar?: string | null;
  isActive: boolean;
  lastLogin?: string | null;
  createdAt: string;
}

export interface Member {
  id: string;
  memberId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  avatar?: string | null;
  emergencyName?: string | null;
  emergencyPhone?: string | null;
  healthNotes?: string | null;
  photoConsent: boolean;
  status: string;
  joinDate: string;
  expiryDate?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MembershipPlan {
  id: string;
  name: string;
  description?: string | null;
  durationDays: number;
  price: number;
  discountPrice?: number | null;
  isActive: boolean;
  features?: string | null;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string | null;
  category: string;
  price: number;
  costPrice?: number | null;
  stock: number;
  minStock: number;
  unit: string;
  image?: string | null;
  isActive: boolean;
}

export interface Sale {
  id: string;
  invoiceNo: string;
  memberId?: string | null;
  total: number;
  tax: number;
  discount: number;
  grandTotal: number;
  paymentMethod: string;
  status: string;
  notes?: string | null;
  createdAt: string;
}

export interface Attendance {
  id: string;
  memberId: string;
  checkIn: string;
  checkOut?: string | null;
  type: string;
  notes?: string | null;
}

export interface Exercise {
  id: string;
  name: string;
  description?: string | null;
  category?: string | null;
  muscleGroup?: string | null;
  difficulty?: string | null;
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description?: string | null;
  difficulty?: string | null;
  duration?: number | null;
  isActive: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: unknown[];
}

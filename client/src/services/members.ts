import { api } from "./api";

export interface MemberListItem {
  id: string;
  memberId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  gender: string | null;
  avatar: string | null;
  status: string;
  joinDate: string;
  lastVisit: string | null;
  totalVisits: number;
  currentPlan: { id: string; name: string; endDate: string } | null;
}

export interface BodyStat {
  id: string;
  memberId: string;
  height: number | null;
  weight: number | null;
  bmi: number | null;
  bodyFat: number | null;
  notes: string | null;
  recordedAt: string;
}

export interface MemberDetail {
  id: string;
  memberId: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string;
  dateOfBirth: string | null;
  gender: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  avatar: string | null;
  barcode: string | null;
  emergencyName: string | null;
  emergencyPhone: string | null;
  emergencyRelation: string | null;
  healthNotes: string | null;
  photoConsent: boolean;
  idType: string | null;
  idNumber: string | null;
  occupation: string | null;
  referralSource: string | null;
  height: number | null;
  weight: number | null;
  bmi: number | null;
  bodyFat: number | null;
  progressPhotos: string | null;
  status: string;
  joinDate: string;
  expiryDate: string | null;
  lastVisit: string | null;
  totalVisits: number;
  notes: string | null;
  createdAt: string;
  totalPaid: number;
  memberships: MembershipWithPlan[];
  attendances: AttendanceRecord[];
  bodyStats: BodyStat[];
  dietPlans: DietPlanRecord[];
  workoutPlans: WorkoutPlanRecord[];
  _count: { attendances: number; membershipPayments: number; trainerSessions: number };
}

export interface MembershipWithPlan {
  id: string;
  planId: string;
  startDate: string;
  endDate: string;
  status: string;
  paymentStatus: string;
  amountPaid: number;
  totalAmount: number;
  plan: { id: string; name: string; description: string | null; durationDays: number; price: number };
  payments: MembershipPaymentRecord[];
}

export interface MembershipPaymentRecord {
  id: string;
  amount: number;
  method: string;
  status: string;
  paidAt: string;
}

export interface AttendanceRecord {
  id: string;
  checkIn: string;
  checkOut: string | null;
  type: string;
}

export interface DietPlanRecord {
  id: string;
  name: string;
  goal: string | null;
  calories: number | null;
  isActive: boolean;
}

export interface WorkoutPlanRecord {
  id: string;
  name: string;
  description: string | null;
  difficulty: string | null;
  isActive: boolean;
  exercises: WorkoutExerciseRecord[];
}

export interface WorkoutExerciseRecord {
  id: string;
  sets: number;
  reps: number;
  weight: number | null;
  order: number;
  exercise: { id: string; name: string; muscleGroup: string | null };
}

export interface CreateMemberInput {
  firstName: string;
  lastName: string;
  email?: string | null;
  phone: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  emergencyName?: string | null;
  emergencyPhone?: string | null;
  emergencyRelation?: string | null;
  healthNotes?: string | null;
  photoConsent?: boolean;
  idType?: string | null;
  idNumber?: string | null;
  occupation?: string | null;
  referralSource?: string | null;
  height?: number | null;
  weight?: number | null;
  bodyFat?: number | null;
  notes?: string | null;
  status?: string;
  joinDate?: string;
  expiryDate?: string | null;
  membershipPlanId?: string | null;
}

export const membersService = {
  async list(params?: {
    search?: string;
    status?: string;
    gender?: string;
    planId?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: string;
  }) {
    const { data } = await api.get("/members", { params });
    return data as {
      success: boolean;
      data: MemberListItem[];
      pagination: { page: number; limit: number; total: number; totalPages: number };
    };
  },

  async create(input: CreateMemberInput) {
    const { data } = await api.post("/members", input);
    return data as { success: boolean; data: MemberDetail };
  },

  async getById(id: string) {
    const { data } = await api.get(`/members/${id}`);
    return data as { success: boolean; data: MemberDetail };
  },

  async update(id: string, input: Partial<CreateMemberInput>) {
    const { data } = await api.put(`/members/${id}`, input);
    return data as { success: boolean; data: MemberDetail };
  },

  async delete(id: string) {
    const { data } = await api.delete(`/members/${id}`);
    return data as { success: boolean; message: string };
  },

  async search(q: string) {
    const { data } = await api.get("/members/search", { params: { q } });
    return data as { success: boolean; data: { id: string; memberId: string; firstName: string; lastName: string; email: string | null; phone: string; avatar: string | null }[] };
  },

  async addBodyStat(memberId: string, input: { height?: number | null; weight?: number | null; bodyFat?: number | null; notes?: string | null; recordedAt?: string }) {
    const { data } = await api.post(`/members/${memberId}/body-stats`, input);
    return data as { success: boolean; data: BodyStat };
  },

  async getBodyStats(memberId: string) {
    const { data } = await api.get(`/members/${memberId}/body-stats`);
    return data as { success: boolean; data: BodyStat[] };
  },

  async deleteBodyStat(statId: string) {
    const { data } = await api.delete(`/members/body-stats/${statId}`);
    return data as { success: boolean; message: string };
  },
};

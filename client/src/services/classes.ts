import { api } from "./api";

export interface GymClassItem {
  id: string; name: string; description: string | null; category: string;
  difficulty: string; duration: number; capacity: number; maxWaitlist: number;
  color: string | null; isActive: boolean; _count: { sessions: number };
  sessions: ClassSessionItem[]; createdAt: string; updatedAt: string;
}

export interface ClassSessionItem {
  id: string; classId: string; trainerId: string; title: string | null;
  date: string; startTime: string; endTime: string; duration: number;
  location: string | null; capacity: number; bookedCount: number;
  waitlistCount: number; status: string; notes: string | null;
  isRecurring: boolean; recurringRule: string | null;
  class: { id: string; name: string; category: string; color: string | null };
  trainer: { id: string; firstName: string; lastName: string; avatar: string | null };
  _count?: { bookings: number; waitlist: number };
}

export interface ClassBookingItem {
  id: string; sessionId: string; memberId: string; status: string;
  bookedAt: string; cancelledAt: string | null; notes: string | null;
  member: { id: string; memberId: string; firstName: string; lastName: string; email: string | null; phone: string | null; avatar: string | null };
  session: ClassSessionItem;
}

export const classesService = {
  list(params?: { search?: string; category?: string; difficulty?: string; isActive?: boolean; page?: number; limit?: number }) {
    return api.get("/classes", { params }).then((r) => r.data) as Promise<{ success: boolean; data: GymClassItem[]; pagination: any }>;
  },
  getById(id: string) {
    return api.get(`/classes/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: GymClassItem & { sessions: ClassSessionItem[] } }>;
  },
  create(input: Partial<GymClassItem>) {
    return api.post("/classes", input).then((r) => r.data) as Promise<{ success: boolean; data: GymClassItem }>;
  },
  update(id: string, input: Partial<GymClassItem>) {
    return api.put(`/classes/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: GymClassItem }>;
  },
  delete(id: string) {
    return api.delete(`/classes/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  listSessions(params?: { classId?: string; trainerId?: string; dateFrom?: string; dateTo?: string; status?: string; page?: number; limit?: number }) {
    return api.get("/classes/sessions/list", { params }).then((r) => r.data) as Promise<{ success: boolean; data: ClassSessionItem[]; pagination: any }>;
  },
  getSession(id: string) {
    return api.get(`/classes/sessions/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: ClassSessionItem & { bookings: any[]; waitlist: any[] } }>;
  },
  createSession(input: { classId: string; trainerId: string; title?: string; date: string; startTime: string; endTime: string; duration?: number; location?: string; capacity?: number; notes?: string }) {
    return api.post("/classes/sessions", input).then((r) => r.data) as Promise<{ success: boolean; data: ClassSessionItem }>;
  },
  updateSession(id: string, input: Partial<ClassSessionItem>) {
    return api.put(`/classes/sessions/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: ClassSessionItem }>;
  },
  deleteSession(id: string) {
    return api.delete(`/classes/sessions/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  bookSession(id: string, memberId?: string) {
    return api.post(`/classes/${id}/book`, { memberId }).then((r) => r.data) as Promise<{ success: boolean; message: string; data: any }>;
  },
  cancelBooking(id: string, bookingId: string) {
    return api.delete(`/classes/${id}/bookings/${bookingId}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  listBookings(params?: { memberId?: string; sessionId?: string; status?: string; page?: number; limit?: number }) {
    return api.get("/classes/bookings", { params }).then((r) => r.data) as Promise<{ success: boolean; data: ClassBookingItem[]; pagination: any }>;
  },
  getDashboardStats() {
    return api.get("/classes/stats/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: any }>;
  },
};

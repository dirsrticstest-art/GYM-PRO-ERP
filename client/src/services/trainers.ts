import { api } from "./api";

export interface TrainerItem {
  id: string; firstName: string; lastName: string; email: string | null;
  phone: string | null; avatar: string | null; address: string | null;
  nationalId: string | null; specialization: string | null; certifications: string | null;
  bio: string | null; yearsOfExperience: number | null; hireDate: string | null;
  employmentStatus: string; salary: number | null; hourlyRate: number | null;
  commissionPct: number; rating: number; isActive: boolean;
  workingHours: string | null; weeklySchedule: string | null;
  maxClients: number; notes: string | null;
  totalSessions?: number; activeMembers?: number; upcomingClasses?: number;
  createdAt: string; updatedAt: string;
}

export interface TrainerDetail extends TrainerItem {
  assignedMembers: any[];
  schedule: any[];
  totalSessions: number; totalClasses: number;
}

export interface TrainerSessionItem {
  id: string; trainerId: string; memberId: string;
  scheduledAt: string; duration: number; status: string;
  type: string; notes: string | null; completedAt: string | null;
  rating: number | null; feedback: string | null; price: number | null;
  member: { id: string; memberId: string; firstName: string; lastName: string; email: string | null; phone: string | null; avatar: string | null };
}

export interface TrainerStats {
  totalSessions: number; completedSessions: number; cancelledSessions: number;
  upcomingSessions: number; activeMembers: number; rating: number;
  totalRevenue: number; monthlySessions: number;
  recentSessions: TrainerSessionItem[];
}

export const trainersService = {
  list(params?: { search?: string; specialization?: string; employmentStatus?: string; isActive?: boolean; page?: number; limit?: number; sortBy?: string; sortOrder?: string }) {
    return api.get("/trainers", { params }).then((r) => r.data) as Promise<{ success: boolean; data: TrainerItem[]; pagination: { page: number; limit: number; total: number; totalPages: number } }>;
  },
  getById(id: string) {
    return api.get(`/trainers/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: TrainerDetail }>;
  },
  create(input: Partial<TrainerItem>) {
    return api.post("/trainers", input).then((r) => r.data) as Promise<{ success: boolean; data: TrainerItem }>;
  },
  update(id: string, input: Partial<TrainerItem>) {
    return api.put(`/trainers/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: TrainerItem }>;
  },
  delete(id: string) {
    return api.delete(`/trainers/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  getStats(id: string) {
    return api.get(`/trainers/${id}/stats`).then((r) => r.data) as Promise<{ success: boolean; data: TrainerStats }>;
  },
  getDashboardStats() {
    return api.get("/trainers/stats/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: any }>;
  },
  listMembers(id: string) {
    return api.get(`/trainers/${id}/members`).then((r) => r.data) as Promise<{ success: boolean; data: any[] }>;
  },
  assignMember(id: string, memberId: string, notes?: string) {
    return api.post(`/trainers/${id}/members`, { memberId, notes }).then((r) => r.data) as Promise<{ success: boolean; data: any }>;
  },
  unassignMember(id: string, memberId: string) {
    return api.delete(`/trainers/${id}/members/${memberId}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  listSessions(id: string, params?: { status?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number }) {
    return api.get(`/trainers/${id}/sessions`, { params }).then((r) => r.data) as Promise<{ success: boolean; data: TrainerSessionItem[]; pagination: any }>;
  },
  createSession(id: string, input: { memberId: string; scheduledAt: string; duration?: number; type?: string; notes?: string; price?: number }) {
    return api.post(`/trainers/${id}/sessions`, input).then((r) => r.data) as Promise<{ success: boolean; data: TrainerSessionItem }>;
  },
  updateSession(id: string, sessionId: string, input: Partial<TrainerSessionItem>) {
    return api.put(`/trainers/${id}/sessions/${sessionId}`, input).then((r) => r.data) as Promise<{ success: boolean; data: TrainerSessionItem }>;
  },
  deleteSession(id: string, sessionId: string) {
    return api.delete(`/trainers/${id}/sessions/${sessionId}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  getSchedule(id: string) {
    return api.get(`/trainers/${id}/schedule`).then((r) => r.data) as Promise<{ success: boolean; data: any[] }>;
  },
  setSchedule(id: string, schedule: { dayOfWeek: number; startTime: string; endTime: string; isActive?: boolean }[]) {
    return api.put(`/trainers/${id}/schedule`, schedule).then((r) => r.data) as Promise<{ success: boolean; data: any[]; message: string }>;
  },
};

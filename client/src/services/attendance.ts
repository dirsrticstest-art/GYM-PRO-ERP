import { api } from "./api";

export interface AttendanceRecord {
  id: string; memberId: string; checkIn: string; checkOut: string | null;
  duration: number | null; type: string; verificationMethod: string | null;
  verifiedBy: string | null; notes: string | null; staffNotes: string | null;
  createdAt: string; updatedAt: string;
  member: {
    id: string; memberId: string; firstName: string; lastName: string;
    email: string | null; phone: string; avatar: string | null;
    barcode?: string | null; totalVisits?: number; lastVisit?: string | null;
  };
}

export interface AttendanceStats {
  totalCheckIns: number; totalCheckOuts: number; uniqueMembers: number;
  averageDailyAttendance: number; peakHour: { hour: number; count: number; label: string } | null;
  expiredMembers: number; frozenMembers: number; period: string;
}

export interface TodayData {
  todayCheckIns: number; todayCheckOuts: number; currentlyInside: number;
  totalToday: number; records: AttendanceRecord[];
  peakHour: { hour: number; count: number; label: string } | null;
}

export interface SearchResult {
  id: string; memberId: string; firstName: string; lastName: string;
  email: string | null; phone: string; avatar: string | null; barcode: string | null;
  status: string; totalVisits: number; lastVisit: string | null;
  activeMembership: { id: string; planName: string; endDate: string; frozenUntil: string | null } | null;
  isInside: boolean;
}

export const attendanceService = {
  list(params?: { search?: string; memberId?: string; type?: string; verificationMethod?: string; dateFrom?: string; dateTo?: string; status?: string; page?: number; limit?: number; sortBy?: string; sortOrder?: string }) {
    return api.get("/attendance", { params }).then((r) => r.data) as Promise<{
      success: boolean; data: AttendanceRecord[]; pagination: { page: number; limit: number; total: number; totalPages: number }
    }>;
  },
  getById(id: string) {
    return api.get(`/attendance/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: AttendanceRecord }>;
  },
  getByMember(memberId: string, params?: { dateFrom?: string; dateTo?: string; page?: number; limit?: number }) {
    return api.get(`/attendance/member/${memberId}`, { params }).then((r) => r.data) as Promise<{
      success: boolean; data: AttendanceRecord[]; pagination: { page: number; limit: number; total: number; totalPages: number }
    }>;
  },
  checkIn(input: { memberId: string; verificationMethod?: string; notes?: string }) {
    return api.post("/attendance/check-in", input).then((r) => r.data) as Promise<{ success: boolean; data: AttendanceRecord; message: string }>;
  },
  checkOut(id: string, notes?: string) {
    return api.post(`/attendance/${id}/check-out`, { notes }).then((r) => r.data) as Promise<{ success: boolean; data: AttendanceRecord; message: string }>;
  },
  quickCheckOut(memberId: string, notes?: string) {
    return api.post(`/attendance/check-out/${memberId}`, { notes }).then((r) => r.data) as Promise<{ success: boolean; data: AttendanceRecord; message: string }>;
  },
  update(id: string, input: { notes?: string; staffNotes?: string }) {
    return api.put(`/attendance/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: AttendanceRecord }>;
  },
  delete(id: string) {
    return api.delete(`/attendance/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>;
  },
  getToday() {
    return api.get("/attendance/today").then((r) => r.data) as Promise<{ success: boolean; data: TodayData }>;
  },
  getCurrentInside() {
    return api.get("/attendance/inside").then((r) => r.data) as Promise<{ success: boolean; data: AttendanceRecord[]; count: number }>;
  },
  getStats(period?: string) {
    return api.get("/attendance/stats", { params: { period } }).then((r) => r.data) as Promise<{ success: boolean; data: AttendanceStats }>;
  },
  searchMember(q: string) {
    return api.get("/attendance/search", { params: { q } }).then((r) => r.data) as Promise<{ success: boolean; data: SearchResult[] }>;
  },
};

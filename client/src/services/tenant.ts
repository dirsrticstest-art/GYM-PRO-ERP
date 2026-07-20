import { api } from "./api";

export interface Company {
  id: string; name: string; code: string; slug: string; logo?: string;
  address?: string; city?: string; country: string; phone?: string; email?: string;
  taxId?: string; taxRate: number; currency: string; timezone: string;
  subscription: string; status: string; maxBranches: number; maxUsers: number;
  branches?: Branch[]; _count?: { branches: number };
}

export interface Branch {
  id: string; companyId: string; name: string; code: string;
  address?: string; city?: string; phone?: string; email?: string;
  country?: string; timezone: string; currency: string; isActive: boolean;
  company?: { name: string; code: string };
  _count?: { users: number; employees: number };
}

export interface SuperAdminDashboard {
  totalCompanies: number; activeCompanies: number; totalBranches: number;
  totalUsers: number; totalMembers: number; totalRevenue: number;
  recentCompanies: Company[];
}

export const tenantService = {
  getSuperAdminDashboard() { return api.get("/tenant/super-admin/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: SuperAdminDashboard }>; },

  listCompanies() { return api.get("/tenant/companies").then((r) => r.data) as Promise<{ success: boolean; data: Company[] }>; },
  getCompany(id: string) { return api.get(`/tenant/companies/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: Company }>; },
  createCompany(input: any) { return api.post("/tenant/companies", input).then((r) => r.data) as Promise<{ success: boolean; data: Company }>; },
  updateCompany(id: string, input: any) { return api.put(`/tenant/companies/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: Company }>; },
  deleteCompany(id: string) { return api.delete(`/tenant/companies/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>; },

  listBranches(params?: any) { return api.get("/tenant/branches", { params }).then((r) => r.data) as Promise<{ success: boolean; data: Branch[] }>; },
  getBranch(id: string) { return api.get(`/tenant/branches/${id}`).then((r) => r.data) as Promise<{ success: boolean; data: Branch }>; },
  createBranch(input: any) { return api.post("/tenant/branches", input).then((r) => r.data) as Promise<{ success: boolean; data: Branch }>; },
  updateBranch(id: string, input: any) { return api.put(`/tenant/branches/${id}`, input).then((r) => r.data) as Promise<{ success: boolean; data: Branch }>; },
  deleteBranch(id: string) { return api.delete(`/tenant/branches/${id}`).then((r) => r.data) as Promise<{ success: boolean; message: string }>; },
};

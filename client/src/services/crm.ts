import { api } from "./api";

export interface Lead {
  id: string; firstName: string; lastName?: string; email?: string; phone?: string;
  source: string; status: string; notes?: string; assignedToId?: string;
  convertedToId?: string; convertedAt?: string; lostReason?: string; createdAt: string;
  assignedTo?: { firstName: string; lastName: string };
  followUps?: FollowUp[];
}

export interface FollowUp {
  id: string; leadId?: string; memberId?: string; type: string; status: string;
  priority: string; title: string; description?: string; assignedToId?: string;
  dueAt?: string; completedAt?: string; notes?: string; createdAt: string;
  lead?: { firstName: string; lastName: string };
  member?: { firstName: string; lastName: string };
  assignedTo?: { firstName: string; lastName: string };
}

export interface SupportTicket {
  id: string; memberId?: string; subject: string; description?: string;
  category: string; priority: string; status: string; assignedToId?: string;
  resolvedAt?: string; notes?: string; createdAt: string;
  member?: { firstName: string; lastName: string };
  assignedTo?: { firstName: string; lastName: string };
}

export interface Campaign {
  id: string; name: string; type: string; status: string; subject?: string;
  content?: string; segmentId?: string; scheduledAt?: string; sentAt?: string;
  sentCount: number; openedCount: number; clickedCount: number; notes?: string;
  segment?: { name: string };
}

export interface CustomerSegment {
  id: string; name: string; description?: string; criteria?: string;
  memberCount: number; _count?: { campaigns: number };
}

export interface CRMDashboard {
  totalMembers: number; activeMembers: number; totalLeads: number;
  newLeads: number; convertedLeads: number; openTickets: number; campaigns: number;
  recentLeads: Lead[]; recentTickets: SupportTicket[];
  topMembers: { id: string; firstName: string; lastName: string; totalSpent: number; totalVisits: number; status: string }[];
}

export interface CRMAnalytics {
  totalMembers: number; activeMembers: number; inactiveMembers: number;
  retentionRate: number; conversionRate: number; avgLifetimeValue: number;
  topSpenders: { firstName: string; lastName: string; totalSpent: number; status: string }[];
}

export const crmService = {
  getDashboard() { return api.get("/crm/dashboard").then((r) => r.data) as Promise<{ success: boolean; data: CRMDashboard }>; },
  getAnalytics() { return api.get("/crm/analytics").then((r) => r.data) as Promise<{ success: boolean; data: CRMAnalytics }>; },

  listLeads(params?: any) { return api.get("/crm/leads", { params }).then((r) => r.data) as Promise<any>; },
  getLead(id: string) { return api.get(`/crm/leads/${id}`).then((r) => r.data) as Promise<any>; },
  createLead(input: any) { return api.post("/crm/leads", input).then((r) => r.data) as Promise<any>; },
  updateLead(id: string, input: any) { return api.put(`/crm/leads/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteLead(id: string) { return api.delete(`/crm/leads/${id}`).then((r) => r.data) as Promise<any>; },
  convertLead(id: string, memberId: string) { return api.put(`/crm/leads/${id}/convert`, { memberId }).then((r) => r.data) as Promise<any>; },

  listFollowUps(params?: any) { return api.get("/crm/follow-ups", { params }).then((r) => r.data) as Promise<any>; },
  createFollowUp(input: any) { return api.post("/crm/follow-ups", input).then((r) => r.data) as Promise<any>; },
  updateFollowUp(id: string, input: any) { return api.put(`/crm/follow-ups/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteFollowUp(id: string) { return api.delete(`/crm/follow-ups/${id}`).then((r) => r.data) as Promise<any>; },

  listTickets(params?: any) { return api.get("/crm/tickets", { params }).then((r) => r.data) as Promise<any>; },
  createTicket(input: any) { return api.post("/crm/tickets", input).then((r) => r.data) as Promise<any>; },
  updateTicket(id: string, input: any) { return api.put(`/crm/tickets/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteTicket(id: string) { return api.delete(`/crm/tickets/${id}`).then((r) => r.data) as Promise<any>; },

  listCampaigns() { return api.get("/crm/campaigns").then((r) => r.data) as Promise<any>; },
  createCampaign(input: any) { return api.post("/crm/campaigns", input).then((r) => r.data) as Promise<any>; },
  updateCampaign(id: string, input: any) { return api.put(`/crm/campaigns/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteCampaign(id: string) { return api.delete(`/crm/campaigns/${id}`).then((r) => r.data) as Promise<any>; },

  listSegments() { return api.get("/crm/segments").then((r) => r.data) as Promise<any>; },
  createSegment(input: any) { return api.post("/crm/segments", input).then((r) => r.data) as Promise<any>; },
  updateSegment(id: string, input: any) { return api.put(`/crm/segments/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteSegment(id: string) { return api.delete(`/crm/segments/${id}`).then((r) => r.data) as Promise<any>; },
};

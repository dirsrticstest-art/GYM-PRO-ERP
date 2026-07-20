import { api } from "./api";

export interface AuditLog {
  id: string; userId?: string; action: string; description?: string;
  entity?: string; entityId?: string; metadata?: string; ipAddress?: string;
  createdAt: string; user?: { firstName: string; lastName: string; email: string };
}

export interface LoginAttempt {
  id: string; userId?: string; email: string; ipAddress?: string;
  userAgent?: string; success: boolean; failReason?: string; createdAt: string;
}

export interface Backup {
  filename: string; size: number; createdAt: string; modifiedAt: string;
}

export interface SystemStatus {
  status: string; uptime: number;
  memory: { heapUsed: string; heapTotal: string; rss: string };
  database: { size: string; records: { users: number; members: number; sales: number } };
  api: { version: string; status: string };
}

export const securityService = {
  listAuditLogs(params?: any) { return api.get("/security/audit-logs", { params }).then((r) => r.data) as Promise<any>; },
  getAuditSummary() { return api.get("/security/audit-logs/summary").then((r) => r.data) as Promise<any>; },
  listLoginAttempts(params?: any) { return api.get("/security/login-attempts", { params }).then((r) => r.data) as Promise<any>; },

  createBackup() { return api.post("/security/backups").then((r) => r.data) as Promise<any>; },
  listBackups() { return api.get("/security/backups").then((r) => r.data) as Promise<any>; },
  restoreBackup(filename: string) { return api.post(`/security/backups/${filename}/restore`).then((r) => r.data) as Promise<any>; },
  deleteBackup(filename: string) { return api.delete(`/security/backups/${filename}`).then((r) => r.data) as Promise<any>; },

  getSystemStatus() { return api.get("/security/system-status").then((r) => r.data) as Promise<{ success: boolean; data: SystemStatus }>; },
};

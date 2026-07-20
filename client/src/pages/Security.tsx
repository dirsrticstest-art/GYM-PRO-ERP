import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Shield, Database, Activity, RefreshCw, Download, Upload, Trash2, Server, AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { securityService, AuditLog, LoginAttempt, Backup, SystemStatus } from "@/services/security";
import { format } from "date-fns";

export function SecurityPage() {
  const [activeTab, setActiveTab] = useState<"overview" | "audit" | "logins" | "backups" | "system">("overview");
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loginAttempts, setLoginAttempts] = useState<LoginAttempt[]>([]);
  const [backups, setBackups] = useState<Backup[]>([]);
  const [sysStatus, setSysStatus] = useState<SystemStatus | null>(null);
  const [auditSummary, setAuditSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const [a, l, b, s, sum] = await Promise.all([
        securityService.listAuditLogs({ limit: 20 }),
        securityService.listLoginAttempts({ limit: 20 }),
        securityService.listBackups(),
        securityService.getSystemStatus(),
        securityService.getAuditSummary(),
      ]);
      setAuditLogs(a.data);
      setLoginAttempts(l.data);
      setBackups(b.data);
      setSysStatus(s.data);
      setAuditSummary(sum.data);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const handleBackup = async () => {
    setBackingUp(true);
    try { await securityService.createBackup(); fetch(); } catch {} finally { setBackingUp(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Security</h1><p className="text-muted-foreground">Audit, backup & system monitoring</p></div>
        <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /></Button>
      </div>

      <div className="flex gap-2 border-b pb-2 flex-wrap">
        {(["overview", "audit", "logins", "backups", "system"] as const).map((tab) => (
          <Button key={tab} variant={activeTab === tab ? "default" : "ghost"} size="sm" onClick={() => setActiveTab(tab)} className="capitalize">{tab}</Button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      : activeTab === "overview" && auditSummary ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Audit Logs</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{auditSummary.totalLogs}</p></CardContent></Card>
            <Card><CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Today's Logs</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{auditSummary.todayLogs}</p></CardContent></Card>
            <Card className={auditSummary.failedLogins > 0 ? "border-red-500" : ""}>
              <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Failed Logins Today</CardTitle></CardHeader>
              <CardContent><p className={`text-2xl font-bold ${auditSummary.failedLogins > 0 ? "text-red-500" : "text-green-500"}`}>{auditSummary.failedLogins}</p></CardContent>
            </Card>
          </div>
          <Card><CardHeader><CardTitle>Top Actions</CardTitle></CardHeader><CardContent><div className="space-y-2">{auditSummary.topActions?.map((a: any) => (<div key={a.action} className="flex justify-between text-sm py-1 border-b"><span>{a.action}</span><Badge variant="secondary">{a.count}</Badge></div>))}</div></CardContent></Card>
          {sysStatus && (
            <Card><CardHeader><CardTitle className="flex items-center gap-2"><Server className="h-5 w-5" /> System Status</CardTitle></CardHeader>
              <CardContent><div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-muted-foreground">Status:</span> <Badge variant={sysStatus.status === "healthy" ? "default" : "destructive"}>{sysStatus.status}</Badge></div>
                <div><span className="text-muted-foreground">Uptime:</span> {Math.floor(sysStatus.uptime / 60)}m</div>
                <div><span className="text-muted-foreground">Memory (RSS):</span> {sysStatus.memory.rss}</div>
                <div><span className="text-muted-foreground">DB Size:</span> {sysStatus.database.size}</div>
              </div></CardContent>
            </Card>
          )}
        </div>
      ) : activeTab === "audit" ? (
        <Card><CardHeader><CardTitle>Audit Logs</CardTitle></CardHeader>
          <CardContent>{auditLogs.length > 0 ? <div className="space-y-2">{auditLogs.map((log) => (<div key={log.id} className="flex items-center justify-between text-sm p-2 rounded-lg border"><div><p className="font-medium">{log.action}</p><p className="text-xs text-muted-foreground">{log.description || log.entity} · {log.user ? `${log.user.firstName} ${log.user.lastName}` : "System"}</p></div><span className="text-xs text-muted-foreground">{format(new Date(log.createdAt), "MMM d, h:mm a")}</span></div>))}</div> : <p className="text-sm text-muted-foreground text-center py-4">No audit logs found</p>}</CardContent>
        </Card>
      ) : activeTab === "logins" ? (
        <Card><CardHeader><CardTitle>Login Attempts</CardTitle></CardHeader>
          <CardContent>{loginAttempts.length > 0 ? <div className="space-y-2">{loginAttempts.map((l) => (<div key={l.id} className="flex items-center justify-between text-sm p-2 rounded-lg border"><div className="flex items-center gap-2">{l.success ? <CheckCircle className="h-4 w-4 text-green-500" /> : <XCircle className="h-4 w-4 text-red-500" />}<div><p className="font-medium">{l.email}</p><p className="text-xs text-muted-foreground">{l.failReason || "Successful"}</p></div></div><span className="text-xs text-muted-foreground">{format(new Date(l.createdAt), "MMM d, h:mm a")}</span></div>))}</div> : <p className="text-sm text-muted-foreground text-center py-4">No login attempts</p>}</CardContent>
        </Card>
      ) : activeTab === "backups" ? (
        <Card><CardHeader className="flex flex-row items-center justify-between"><CardTitle>Backups</CardTitle><Button size="sm" onClick={handleBackup} disabled={backingUp}><Database className="h-4 w-4 mr-2" />{backingUp ? "Backing up..." : "Create Backup"}</Button></CardHeader>
          <CardContent>{backups.length > 0 ? <div className="space-y-2">{backups.map((b) => (<div key={b.filename} className="flex items-center justify-between text-sm p-2 rounded-lg border"><div><p className="font-medium">{b.filename}</p><p className="text-xs text-muted-foreground">{(b.size / 1024).toFixed(1)} KB · {format(new Date(b.createdAt), "MMM d, yyyy h:mm a")}</p></div><div className="flex gap-1"><Button variant="ghost" size="icon" className="h-7 w-7" onClick={async () => { if (window.confirm("Restore this backup?")) { await securityService.restoreBackup(b.filename); alert("Restore complete. Server restart required."); } }}><Upload className="h-3 w-3" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={async () => { if (window.confirm("Delete?")) { await securityService.deleteBackup(b.filename); fetch(); } }}><Trash2 className="h-3 w-3" /></Button></div></div>))}</div> : <p className="text-sm text-muted-foreground text-center py-4">No backups yet. Create your first backup.</p>}</CardContent>
        </Card>
      ) : sysStatus ? (
        <Card><CardHeader><CardTitle className="flex items-center gap-2"><Server className="h-5 w-5" /> System Status</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4"><div className="p-3 rounded-lg border"><p className="text-sm text-muted-foreground">Status</p><Badge variant={sysStatus.status === "healthy" ? "default" : "destructive"} className="mt-1">{sysStatus.status}</Badge></div><div className="p-3 rounded-lg border"><p className="text-sm text-muted-foreground">Uptime</p><p className="text-lg font-bold mt-1">{Math.floor(sysStatus.uptime / 60)}m {sysStatus.uptime % 60}s</p></div></div>
            <div><h3 className="font-semibold mb-2">Memory</h3><div className="grid grid-cols-3 gap-2 text-sm">{Object.entries(sysStatus.memory).map(([k, v]) => (<div key={k} className="p-2 rounded bg-muted"><p className="text-muted-foreground capitalize">{k}</p><p className="font-medium">{v}</p></div>))}</div></div>
            <div><h3 className="font-semibold mb-2">Database</h3><div className="grid grid-cols-2 gap-2 text-sm"><div className="p-2 rounded bg-muted"><p className="text-muted-foreground">Size</p><p className="font-medium">{sysStatus.database.size}</p></div><div className="p-2 rounded bg-muted"><p className="text-muted-foreground">Users/Members/Sales</p><p className="font-medium">{sysStatus.database.records.users} / {sysStatus.database.records.members} / {sysStatus.database.records.sales}</p></div></div></div>
            <div><h3 className="font-semibold mb-2">API</h3><div className="grid grid-cols-2 gap-2 text-sm"><div className="p-2 rounded bg-muted"><p className="text-muted-foreground">Version</p><p className="font-medium">{sysStatus.api.version}</p></div><div className="p-2 rounded bg-muted"><p className="text-muted-foreground">Status</p><Badge variant="default">{sysStatus.api.status}</Badge></div></div></div>
          </CardContent>
        </Card>
      ) : null}
    </motion.div>
  );
}

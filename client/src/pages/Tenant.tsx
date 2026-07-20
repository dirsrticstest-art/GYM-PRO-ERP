import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Building2, Globe, Users, DollarSign, RefreshCw, Plus, Edit2, Trash2, Layers } from "lucide-react";
import { tenantService, Company, Branch, SuperAdminDashboard } from "@/services/tenant";

const emptyCompany = { name: "", code: "", slug: "", email: "", phone: "", city: "", country: "US", currency: "USD", timezone: "UTC" };
const emptyBranch = { companyId: "", name: "", code: "", phone: "", email: "", address: "", city: "", country: "US" };

export function TenantPage() {
  const [dash, setDash] = useState<SuperAdminDashboard | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [companyDialog, setCompanyDialog] = useState(false);
  const [branchDialog, setBranchDialog] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [companyForm, setCompanyForm] = useState(emptyCompany);
  const [branchForm, setBranchForm] = useState(emptyBranch);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<"dashboard" | "companies" | "branches">("dashboard");

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const [d, c, b] = await Promise.all([
        tenantService.getSuperAdminDashboard(),
        tenantService.listCompanies(),
        tenantService.listBranches(),
      ]);
      setDash(d.data);
      setCompanies(c.data);
      setBranches(b.data);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const saveCompany = async () => {
    setSaving(true);
    try {
      if (editingCompany) await tenantService.updateCompany(editingCompany.id, companyForm);
      else await tenantService.createCompany(companyForm);
      setCompanyDialog(false);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  const saveBranch = async () => {
    setSaving(true);
    try {
      if (editingBranch) await tenantService.updateBranch(editingBranch.id, branchForm);
      else await tenantService.createBranch(branchForm);
      setBranchDialog(false);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Multi-Tenant</h1><p className="text-muted-foreground">Enterprise company & branch management</p></div>
        <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /></Button>
      </div>

      <div className="flex gap-2 border-b pb-2">
        <Button variant={activeTab === "dashboard" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("dashboard")}>Dashboard</Button>
        <Button variant={activeTab === "companies" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("companies")}>Companies</Button>
        <Button variant={activeTab === "branches" ? "default" : "ghost"} size="sm" onClick={() => setActiveTab("branches")}>Branches</Button>
      </div>

      {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      : activeTab === "dashboard" && dash ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Companies</CardTitle><Building2 className="h-4 w-4 text-blue-600" /></CardHeader><CardContent><p className="text-2xl font-bold">{dash.activeCompanies}<span className="text-sm text-muted-foreground">/{dash.totalCompanies}</span></p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Branches</CardTitle><Layers className="h-4 w-4 text-green-600" /></CardHeader><CardContent><p className="text-2xl font-bold">{dash.totalBranches}</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Users</CardTitle><Users className="h-4 w-4 text-purple-600" /></CardHeader><CardContent><p className="text-2xl font-bold">{dash.totalUsers}</p></CardContent></Card>
            <Card><CardHeader className="flex flex-row items-center justify-between pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle><DollarSign className="h-4 w-4 text-green-600" /></CardHeader><CardContent><p className="text-2xl font-bold">${dash.totalRevenue.toFixed(2)}</p></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>Recent Companies</CardTitle></CardHeader><CardContent>{dash.recentCompanies.map((c) => (<div key={c.id} className="flex items-center justify-between py-2 border-b last:border-0"><div><p className="font-medium">{c.name}</p><p className="text-xs text-muted-foreground">{c.code} · {c._count?.branches || 0} branches</p></div><Badge>{c.status}</Badge></div>))}</CardContent></Card>
        </div>
      ) : activeTab === "companies" ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Companies</CardTitle><Button size="sm" onClick={() => { setEditingCompany(null); setCompanyForm(emptyCompany); setCompanyDialog(true); }}><Plus className="h-4 w-4 mr-2" /> Add</Button></CardHeader>
          <CardContent><div className="space-y-3">{companies.map((c) => (<div key={c.id} className="flex items-center justify-between p-3 rounded-lg border"><div><p className="font-semibold">{c.name}</p><p className="text-xs text-muted-foreground">{c.code} · {c.slug} · {c.currency}</p></div><div className="flex items-center gap-2"><Badge variant={c.status === "ACTIVE" ? "default" : "secondary"}>{c.status}</Badge><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingCompany(c); setCompanyForm({ name: c.name, code: c.code, slug: c.slug, email: c.email || "", phone: c.phone || "", city: c.city || "", country: c.country, currency: c.currency, timezone: c.timezone }); setCompanyDialog(true); }}><Edit2 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={async () => { if (window.confirm("Delete?")) { await tenantService.deleteCompany(c.id); fetch(); } }}><Trash2 className="h-4 w-4" /></Button></div></div>))}</div></CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between"><CardTitle>Branches</CardTitle><Button size="sm" onClick={() => { setEditingBranch(null); setBranchForm({ ...emptyBranch, companyId: companies[0]?.id || "" }); setBranchDialog(true); }}><Plus className="h-4 w-4 mr-2" /> Add</Button></CardHeader>
          <CardContent><div className="space-y-3">{branches.map((b) => (<div key={b.id} className="flex items-center justify-between p-3 rounded-lg border"><div><p className="font-semibold">{b.name}</p><p className="text-xs text-muted-foreground">{b.company?.name} · {b.code} · {b.city || "-"}</p></div><div className="flex items-center gap-2"><Badge variant={b.isActive ? "default" : "secondary"}>{b.isActive ? "Active" : "Inactive"}</Badge><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingBranch(b); setBranchForm({ companyId: b.companyId, name: b.name, code: b.code, phone: b.phone || "", email: b.email || "", address: b.address || "", city: b.city || "", country: b.country || "US" }); setBranchDialog(true); }}><Edit2 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={async () => { if (window.confirm("Delete?")) { await tenantService.deleteBranch(b.id); fetch(); } }}><Trash2 className="h-4 w-4" /></Button></div></div>))}</div></CardContent>
        </Card>
      )}

      <Dialog open={companyDialog} onOpenChange={setCompanyDialog}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{editingCompany ? "Edit" : "Add"} Company</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium">Name *</label><Input value={companyForm.name} onChange={(e) => setCompanyForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Code *</label><Input value={companyForm.code} onChange={(e) => setCompanyForm((f) => ({ ...f, code: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Slug *</label><Input value={companyForm.slug} onChange={(e) => setCompanyForm((f) => ({ ...f, slug: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Email</label><Input value={companyForm.email} onChange={(e) => setCompanyForm((f) => ({ ...f, email: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Phone</label><Input value={companyForm.phone} onChange={(e) => setCompanyForm((f) => ({ ...f, phone: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">City</label><Input value={companyForm.city} onChange={(e) => setCompanyForm((f) => ({ ...f, city: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Currency</label><Input value={companyForm.currency} onChange={(e) => setCompanyForm((f) => ({ ...f, currency: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Timezone</label><Input value={companyForm.timezone} onChange={(e) => setCompanyForm((f) => ({ ...f, timezone: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setCompanyDialog(false)}>Cancel</Button><Button onClick={saveCompany} disabled={saving || !companyForm.name || !companyForm.code || !companyForm.slug}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={branchDialog} onOpenChange={setBranchDialog}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{editingBranch ? "Edit" : "Add"} Branch</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><label className="text-sm font-medium">Company</label>
              <select className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={branchForm.companyId} onChange={(e) => setBranchForm((f) => ({ ...f, companyId: e.target.value }))}>
                <option value="">Select company</option>
                {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="text-sm font-medium">Name *</label><Input value={branchForm.name} onChange={(e) => setBranchForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Code *</label><Input value={branchForm.code} onChange={(e) => setBranchForm((f) => ({ ...f, code: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Phone</label><Input value={branchForm.phone} onChange={(e) => setBranchForm((f) => ({ ...f, phone: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">City</label><Input value={branchForm.city} onChange={(e) => setBranchForm((f) => ({ ...f, city: e.target.value }))} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setBranchDialog(false)}>Cancel</Button><Button onClick={saveBranch} disabled={saving || !branchForm.companyId || !branchForm.name || !branchForm.code}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

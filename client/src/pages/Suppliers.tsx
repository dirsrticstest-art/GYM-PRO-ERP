import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Search, Plus, RefreshCw, ChevronLeft, ChevronRight, Eye, Edit2, Trash2, Building2, Star } from "lucide-react";
import { procurementService, Supplier } from "@/services/procurement";

const emptyForm = { name: "", code: "", email: "", phone: "", mobile: "", contactName: "", city: "", category: "", taxId: "", paymentTerms: "", creditLimit: 0, notes: "" };

export function SuppliersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const params: any = { page, limit: 20 }; if (search) params.search = search; const r = await procurementService.listSuppliers(params); setItems(r.data); setTotalPages(r.pagination.totalPages); setTotal(r.pagination.total); } catch {} finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (item: Supplier) => { setEditing(item); setForm({ name: item.name, code: item.code, contactName: item.contactName || "", email: item.email || "", phone: item.phone || "", mobile: item.mobile || "", city: item.city || "", category: item.category || "", taxId: item.taxId || "", paymentTerms: item.paymentTerms || "", creditLimit: item.creditLimit, notes: item.notes || "" }); setDialogOpen(true); };

  const handleSave = async () => {
    setSaving(true);
    try { if (editing) await procurementService.updateSupplier(editing.id, form); else await procurementService.createSupplier(form); setDialogOpen(false); fetch(); } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => { if (!window.confirm("Delete?")) return; try { await procurementService.deleteSupplier(id); fetch(); } catch {} };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Suppliers</h1><p className="text-muted-foreground">{total} suppliers</p></div>
        <div className="flex gap-2"><Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /></Button><Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Add Supplier</Button></div>
      </div>
      <Card>
        <CardHeader className="pb-3"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Search suppliers..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div></CardHeader>
        <CardContent>
          {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          : items.length === 0 ? <div className="text-center py-12 text-muted-foreground">No suppliers found</div>
          : <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((s) => (
              <Card key={s.id} className="cursor-pointer hover:border-primary transition-colors" onClick={() => navigate(`/procurement/suppliers/${s.id}`)}>
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2"><Building2 className="h-5 w-5 text-primary" /><div><p className="font-semibold">{s.name}</p><p className="text-xs text-muted-foreground">{s.code}</p></div></div>
                    <div className="flex gap-1">{s.blacklisted ? <Badge variant="destructive">BL</Badge> : <Badge variant={s.isActive ? "default" : "secondary"}>{s.isActive ? "Active" : "Inactive"}</Badge>}</div>
                  </div>
                  {s.category && <div className="flex items-center gap-1 text-xs text-muted-foreground">{s.category}</div>}
                  {s.rating > 0 && <div className="flex text-amber-400">{Array.from({ length: s.rating }).map((_, i) => <Star key={i} className="h-3 w-3 fill-current" />)}</div>}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground"><span>Orders: {s.orderCount || 0}</span><span>Balance: ${s.balance.toFixed(2)}</span></div>
                  <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/procurement/suppliers/${s.id}`)}><Eye className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Edit2 className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(s.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>}
          {totalPages > 1 && <div className="flex items-center justify-between pt-4"><p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div></div>}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Supplier" : "Add Supplier"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium">Name *</label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Code *</label><Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Contact</label><Input value={form.contactName} onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Category</label><Input value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Email</label><Input value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Phone</label><Input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">City</label><Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Tax ID</label><Input value={form.taxId} onChange={(e) => setForm((f) => ({ ...f, taxId: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Payment Terms</label><Input value={form.paymentTerms} onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Credit Limit</label><Input type="number" value={form.creditLimit} onChange={(e) => setForm((f) => ({ ...f, creditLimit: parseFloat(e.target.value) || 0 }))} /></div>
            <div className="col-span-2"><label className="text-sm font-medium">Notes</label><Input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name || !form.code}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

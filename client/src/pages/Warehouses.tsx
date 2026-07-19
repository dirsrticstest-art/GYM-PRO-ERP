import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Search, Plus, RefreshCw, ChevronLeft, ChevronRight, Eye, Edit2, Trash2, Warehouse, MapPin, Layers } from "lucide-react";
import { inventoryService, Warehouse as WarehouseType, WarehouseZone } from "@/services/inventory";

const emptyForm = { name: "", code: "", description: "", address: "", city: "", capacity: 0 };
const emptyZone = { warehouseId: "", name: "", code: "", description: "", capacity: 0 };

export function WarehousesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<WarehouseType[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [zoneDialogOpen, setZoneDialogOpen] = useState(false);
  const [editing, setEditing] = useState<WarehouseType | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [zoneForm, setZoneForm] = useState(emptyZone);
  const [targetWarehouse, setTargetWarehouse] = useState<string>("");

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      const r = await inventoryService.listWarehouses(params);
      setItems(r.data);
      setTotalPages(r.pagination.totalPages);
      setTotal(r.pagination.total);
    } catch {} finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (item: WarehouseType) => { setEditing(item); setForm({ name: item.name, code: item.code, description: item.description || "", address: item.address || "", city: item.city || "", capacity: item.capacity }); setDialogOpen(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editing) await inventoryService.updateWarehouse(editing.id, form);
      else await inventoryService.createWarehouse(form);
      setDialogOpen(false);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this warehouse?")) return;
    try { await inventoryService.deleteWarehouse(id); fetch(); } catch {}
  };

  const handleAddZone = async () => {
    setSaving(true);
    try {
      await inventoryService.createZone(zoneForm);
      setZoneDialogOpen(false);
      setZoneForm(emptyZone);
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Warehouses</h1><p className="text-muted-foreground">{total} warehouses</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
          <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" /> Add Warehouse</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-10" placeholder="Search warehouses..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No warehouses found</div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((w) => (
                <Card key={w.id} className="cursor-pointer hover:border-primary transition-colors" onClick={() => navigate(`/warehouses/${w.id}`)}>
                  <CardContent className="pt-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <Warehouse className="h-5 w-5 text-primary" />
                        <div>
                          <p className="font-semibold">{w.name}</p>
                          <p className="text-xs text-muted-foreground">{w.code}</p>
                        </div>
                      </div>
                      <Badge variant={w.isActive ? "default" : "secondary"}>{w.isActive ? "Active" : "Inactive"}</Badge>
                    </div>
                    {w.city && <div className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="h-3 w-3" />{w.city}</div>}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Layers className="h-3 w-3" />{w.zoneCount || 0} zones</span>
                      <span className="flex items-center gap-1"><Warehouse className="h-3 w-3" />{w.productCount || 0} products</span>
                    </div>
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => { setTargetWarehouse(w.id); setZoneForm({ ...emptyZone, warehouseId: w.id }); setZoneDialogOpen(true); }}>+ Zone</Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(w)}><Edit2 className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(w.id)}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editing ? "Edit Warehouse" : "Add Warehouse"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium">Name *</label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Code *</label><Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} /></div>
            <div className="col-span-2"><label className="text-sm font-medium">Description</label><Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
            <div className="col-span-2"><label className="text-sm font-medium">Address</label><Input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">City</label><Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Capacity</label><Input type="number" value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: parseInt(e.target.value) || 0 }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name || !form.code}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={zoneDialogOpen} onOpenChange={setZoneDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Add Zone</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><label className="text-sm font-medium">Name *</label><Input value={zoneForm.name} onChange={(e) => setZoneForm((f) => ({ ...f, name: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Code</label><Input value={zoneForm.code || ""} onChange={(e) => setZoneForm((f) => ({ ...f, code: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Description</label><Input value={zoneForm.description || ""} onChange={(e) => setZoneForm((f) => ({ ...f, description: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Capacity</label><Input type="number" value={zoneForm.capacity} onChange={(e) => setZoneForm((f) => ({ ...f, capacity: parseInt(e.target.value) || 0 }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setZoneDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddZone} disabled={saving || !zoneForm.name}><Plus className="h-4 w-4 mr-2" /> Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

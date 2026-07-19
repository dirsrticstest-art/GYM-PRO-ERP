import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Loader2, ArrowLeft, Warehouse, MapPin, Layers, Plus, Edit2, Trash2, Package } from "lucide-react";
import { inventoryService, Warehouse as WarehouseType } from "@/services/inventory";

export function WarehouseDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [warehouse, setWarehouse] = useState<WarehouseType | null>(null);
  const [loading, setLoading] = useState(true);
  const [shelfDialogOpen, setShelfDialogOpen] = useState(false);
  const [shelfZoneId, setShelfZoneId] = useState("");
  const [shelfName, setShelfName] = useState("");
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try { const r = await inventoryService.getWarehouse(id); setWarehouse(r.data); } catch {} finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleAddShelf = async () => {
    setSaving(true);
    try {
      await inventoryService.createShelf({ zoneId: shelfZoneId, name: shelfName });
      setShelfDialogOpen(false);
      setShelfName("");
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!warehouse) return <div className="text-center py-12 text-muted-foreground">Warehouse not found</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/warehouses")}><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardContent className="pt-6 space-y-4">
            <div className="flex items-center gap-3">
              <Warehouse className="h-8 w-8 text-primary" />
              <div>
                <h2 className="text-xl font-bold">{warehouse.name}</h2>
                <p className="text-sm text-muted-foreground">{warehouse.code}</p>
              </div>
            </div>
            <Badge variant={warehouse.isActive ? "default" : "secondary"}>{warehouse.isActive ? "Active" : "Inactive"}</Badge>
            {warehouse.city && <div className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4" />{warehouse.city}</div>}
            {warehouse.branch && <div className="text-sm"><span className="text-muted-foreground">Branch:</span> {warehouse.branch.name}</div>}
            <Separator />
            <div className="grid grid-cols-2 gap-4 text-center">
              <div><p className="text-2xl font-bold">{warehouse.productCount || 0}</p><p className="text-xs text-muted-foreground">Products</p></div>
              <div><p className="text-2xl font-bold">{warehouse.zones?.length || 0}</p><p className="text-xs text-muted-foreground">Zones</p></div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2"><Layers className="h-5 w-5" /> Storage Zones</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {warehouse.zones && warehouse.zones.length > 0 ? warehouse.zones.map((zone) => (
              <div key={zone.id} className="border rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div><p className="font-semibold">{zone.name}</p>{zone.code && <p className="text-xs text-muted-foreground">{zone.code}</p>}</div>
                  <Badge variant={zone.isActive ? "default" : "secondary"}>{zone.isActive ? "Active" : "Inactive"}</Badge>
                </div>
                {zone.description && <p className="text-sm text-muted-foreground">{zone.description}</p>}
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{zone.shelves?.length || 0} shelves</span>
                  <Button size="sm" variant="outline" onClick={() => { setShelfZoneId(zone.id); setShelfDialogOpen(true); }}>
                    <Plus className="h-3 w-3 mr-1" /> Add Shelf
                  </Button>
                </div>
                {zone.shelves && zone.shelves.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {zone.shelves.map((shelf) => (
                      <div key={shelf.id} className="inline-flex items-center gap-1 bg-muted rounded-md px-2 py-1 text-xs">
                        <Package className="h-3 w-3" /> {shelf.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )) : <p className="text-sm text-muted-foreground text-center py-4">No zones created yet</p>}
          </CardContent>
        </Card>
      </div>

      <Dialog open={shelfDialogOpen} onOpenChange={setShelfDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Add Shelf</DialogTitle></DialogHeader>
          <div><label className="text-sm font-medium">Shelf Name *</label><Input value={shelfName} onChange={(e) => setShelfName(e.target.value)} placeholder="e.g., A1, B2" /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShelfDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddShelf} disabled={saving || !shelfName}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, RefreshCw, ChevronLeft, ChevronRight, Plus, Minus, Package, TrendingDown, AlertTriangle } from "lucide-react";
import { inventoryService, InventoryItem, Warehouse } from "@/services/inventory";

export function InventoryItemsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalValue, setTotalValue] = useState(0);
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [actionDialog, setActionDialog] = useState<"stockIn" | "stockOut" | "adjust" | null>(null);
  const [targetProduct, setTargetProduct] = useState<InventoryItem | null>(null);
  const [actionQty, setActionQty] = useState(0);
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (warehouseFilter) params.warehouseId = warehouseFilter;
      if (lowStockFilter) params.lowStock = true;
      const [r, wRes] = await Promise.all([
        inventoryService.listInventory(params),
        inventoryService.listWarehouses({ limit: 50 }),
      ]);
      setItems(r.data);
      setTotalPages(r.pagination.totalPages);
      setTotal(r.pagination.total);
      if (r.meta) setTotalValue(r.meta.totalValue);
      setWarehouses(wRes.data);
    } catch {} finally { setLoading(false); }
  }, [search, page, warehouseFilter, lowStockFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleStockIn = async () => {
    if (!targetProduct) return;
    setSaving(true);
    try {
      await inventoryService.stockIn({ productId: targetProduct.productId, warehouseId: targetProduct.warehouseId, quantity: actionQty });
      setActionDialog(null);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  const handleStockOut = async () => {
    if (!targetProduct) return;
    setSaving(true);
    try {
      await inventoryService.stockOut({ productId: targetProduct.productId, warehouseId: targetProduct.warehouseId, quantity: actionQty });
      setActionDialog(null);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Stock Items</h1><p className="text-muted-foreground">{total} items · ${totalValue.toFixed(2)} total value</p></div>
        <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Search by product name or SKU..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Select value={warehouseFilter} onValueChange={(v) => { setWarehouseFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[180px]"><SelectValue placeholder="All Warehouses" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Warehouses</SelectItem>
                {warehouses.map((w) => <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button variant={lowStockFilter ? "default" : "outline"} onClick={() => { setLowStockFilter(!lowStockFilter); setPage(1); }}>
              <AlertTriangle className="h-4 w-4 mr-2" /> Low Stock
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No inventory items found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-3 px-2 font-medium">Product</th>
                    <th className="text-left py-3 px-2 font-medium hidden md:table-cell">SKU</th>
                    <th className="text-left py-3 px-2 font-medium hidden lg:table-cell">Warehouse</th>
                    <th className="text-right py-3 px-2 font-medium">Qty</th>
                    <th className="text-right py-3 px-2 font-medium hidden sm:table-cell">Reserved</th>
                    <th className="text-right py-3 px-2 font-medium hidden sm:table-cell">Available</th>
                    <th className="text-right py-3 px-2 font-medium hidden lg:table-cell">Min</th>
                    <th className="text-right py-3 px-2 font-medium hidden lg:table-cell">Value</th>
                    <th className="text-right py-3 px-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((inv) => {
                    const available = inv.quantity - inv.reservedQty;
                    const isLow = inv.quantity <= inv.minStock;
                    const value = (inv.averageCost || 0) * inv.quantity;
                    return (
                      <tr key={inv.id} className={`border-b hover:bg-muted/50 ${isLow ? "bg-amber-50 dark:bg-amber-950/10" : ""}`}>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-sm">💪</div>
                            <div><p className="font-medium">{inv.product.name}</p><p className="text-xs text-muted-foreground">{inv.product.unit}</p></div>
                          </div>
                        </td>
                        <td className="py-3 px-2 hidden md:table-cell text-muted-foreground">{inv.product.sku}</td>
                        <td className="py-3 px-2 hidden lg:table-cell">{inv.warehouse?.name || "-"}</td>
                        <td className="py-3 px-2 text-right">
                          <Badge variant={isLow ? "destructive" : inv.quantity === 0 ? "secondary" : "default"}>{inv.quantity}</Badge>
                        </td>
                        <td className="py-3 px-2 text-right hidden sm:table-cell">{inv.reservedQty}</td>
                        <td className="py-3 px-2 text-right hidden sm:table-cell font-medium">{available}</td>
                        <td className="py-3 px-2 text-right hidden lg:table-cell">{inv.minStock}</td>
                        <td className="py-3 px-2 text-right hidden lg:table-cell">${value.toFixed(2)}</td>
                        <td className="py-3 px-2 text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-green-600" title="Stock In"
                              onClick={() => { setTargetProduct(inv); setActionQty(1); setActionDialog("stockIn"); }}>
                              <Plus className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-red-600" title="Stock Out"
                              onClick={() => { setTargetProduct(inv); setActionQty(1); setActionDialog("stockOut"); }}>
                              <Minus className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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

      <Dialog open={actionDialog === "stockIn"} onOpenChange={(o) => !o && setActionDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Stock In</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{targetProduct?.product.name} ({targetProduct?.product.sku})</p>
          <div><label className="text-sm font-medium">Quantity</label><Input type="number" min="1" value={actionQty} onChange={(e) => setActionQty(parseInt(e.target.value) || 0)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>Cancel</Button>
            <Button onClick={handleStockIn} disabled={saving || actionQty <= 0}><Plus className="h-4 w-4 mr-2" /> Add Stock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={actionDialog === "stockOut"} onOpenChange={(o) => !o && setActionDialog(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Stock Out</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">{targetProduct?.product.name} ({targetProduct?.product.sku})</p>
          <div><label className="text-sm font-medium">Quantity</label><Input type="number" min="1" value={actionQty} onChange={(e) => setActionQty(parseInt(e.target.value) || 0)} /></div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleStockOut} disabled={saving || actionQty <= 0}><Minus className="h-4 w-4 mr-2" /> Remove Stock</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

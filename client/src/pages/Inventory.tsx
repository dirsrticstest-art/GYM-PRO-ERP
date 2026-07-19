import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, RefreshCw, Warehouse, Package, AlertTriangle, Clock, DollarSign, TrendingDown, Eye, ArrowUpDown, Plus } from "lucide-react";
import { inventoryService, InventoryDashboard } from "@/services/inventory";

export function InventoryPage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<InventoryDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const r = await inventoryService.getDashboard(); setDashboard(r.data); } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Inventory</h1><p className="text-muted-foreground">Warehouse & stock management</p></div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
          <Button onClick={() => navigate("/warehouses")}><Warehouse className="h-4 w-4 mr-2" /> Warehouses</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : dashboard ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Inventory Value</CardTitle>
                <DollarSign className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">${dashboard.totalValue.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Products</CardTitle>
                <Package className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dashboard.totalProducts}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Warehouses</CardTitle>
                <Warehouse className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dashboard.totalWarehouses}</p></CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => navigate("/inventory/items")}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">View Stock</CardTitle>
                <Eye className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">Details →</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className={dashboard.lowStockCount > 0 ? "border-amber-500" : ""}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock</CardTitle>
                <AlertTriangle className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-amber-500">{dashboard.lowStockCount}</p></CardContent>
            </Card>
            <Card className={dashboard.outOfStock > 0 ? "border-red-500" : ""}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Out of Stock</CardTitle>
                <TrendingDown className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-red-500">{dashboard.outOfStock}</p></CardContent>
            </Card>
            <Card className={dashboard.nearExpiry > 0 ? "border-orange-500" : ""}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Near Expiry</CardTitle>
                <Clock className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-orange-500">{dashboard.nearExpiry}</p></CardContent>
            </Card>
            <Card className={dashboard.expired > 0 ? "border-destructive" : ""}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Expired</CardTitle>
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-destructive">{dashboard.expired}</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><ArrowUpDown className="h-5 w-5" /> Recent Movements</CardTitle></CardHeader>
              <CardContent>
                <div className="flex gap-2 mb-4">
                  <Button size="sm" onClick={() => navigate("/inventory/items")}><Package className="h-4 w-4 mr-2" /> Stock Items</Button>
                  <Button size="sm" variant="outline" onClick={() => navigate("/inventory/transfers")}><ArrowUpDown className="h-4 w-4 mr-2" /> Transfers</Button>
                </div>
                {dashboard.recentMovements.length > 0 ? (
                  <div className="space-y-2">
                    {dashboard.recentMovements.slice(0, 8).map((m) => (
                      <div key={m.id} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-muted/50">
                        <div className="flex items-center gap-2">
                          <Badge variant={m.type === "STOCK_IN" || m.type === "TRANSFER_IN" ? "default" : m.type === "STOCK_OUT" || m.type === "TRANSFER_OUT" ? "destructive" : "secondary"} className="text-xs">
                            {m.type.replace("_", " ")}
                          </Badge>
                          <span className="font-medium truncate max-w-[150px]">{m.product.name}</span>
                        </div>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <span className={m.quantity > 0 ? "text-green-600" : "text-red-600"}>{m.quantity > 0 ? "+" : ""}{m.quantity}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">No movements yet</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/warehouses")}><Warehouse className="h-4 w-4 mr-2" /> Manage Warehouses</Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/inventory/items")}><Package className="h-4 w-4 mr-2" /> View Stock Levels</Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/inventory/transfers")}><ArrowUpDown className="h-4 w-4 mr-2" /> View Transfers</Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/inventory/movements")}><Clock className="h-4 w-4 mr-2" /> Movement History</Button>
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </motion.div>
  );
}

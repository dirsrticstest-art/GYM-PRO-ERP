import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, ShoppingCart, DollarSign, TrendingUp, Package, ShoppingBag, ArrowRight, Plus } from "lucide-react";
import { storeService, StoreDashboard } from "@/services/store";
import { format } from "date-fns";

export function StorePage() {
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState<StoreDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("today");

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const r = await storeService.getDashboard({ period }); setDashboard(r.data); } catch {} finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Store</h1><p className="text-muted-foreground">Supplement store POS system</p></div>
        <div className="flex gap-2">
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This Week</SelectItem>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={() => navigate("/pos")}><ShoppingCart className="h-4 w-4 mr-2" /> Open POS</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : dashboard ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">${dashboard.revenue.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Orders</CardTitle>
                <ShoppingBag className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dashboard.orderCount}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Avg Order Value</CardTitle>
                <TrendingUp className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">${dashboard.averageOrderValue.toFixed(2)}</p></CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary transition-colors" onClick={() => navigate("/products")}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Products</CardTitle>
                <Package className="h-4 w-4 text-orange-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">Manage <ArrowRight className="h-4 w-4 inline" /></p></CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Recent Sales</CardTitle></CardHeader>
              <CardContent>
                {dashboard.recentSales.length > 0 ? (
                  <div className="space-y-3">
                    {dashboard.recentSales.map((sale) => (
                      <div key={sale.id} className="flex items-center justify-between text-sm cursor-pointer hover:bg-muted/50 rounded-lg p-2" onClick={() => navigate(`/sales/${sale.id}`)}>
                        <div>
                          <p className="font-medium">{sale.invoiceNo}</p>
                          <p className="text-xs text-muted-foreground">{sale.customer ? `${sale.customer.firstName} ${sale.customer.lastName}` : "Walk-in"}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">${sale.grandTotal.toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">{format(new Date(sale.createdAt), "h:mm a")}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">No sales yet</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Top Products</CardTitle></CardHeader>
              <CardContent>
                {dashboard.topProducts.length > 0 ? (
                  <div className="space-y-3">
                    {dashboard.topProducts.map((p, i) => (
                      <div key={p.productId} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span className="w-5 text-muted-foreground font-medium">#{i + 1}</span>
                          <span className="font-medium truncate max-w-[200px]">{p.name}</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-muted-foreground">x{p.quantity}</span>
                          <span className="font-medium">${p.total.toFixed(2)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">No data yet</p>}
              </CardContent>
            </Card>
          </div>

          <div className="flex gap-3 flex-wrap">
            <Button variant="outline" onClick={() => navigate("/sales")}><ShoppingBag className="h-4 w-4 mr-2" /> Sales History</Button>
            <Button variant="outline" onClick={() => navigate("/products")}><Package className="h-4 w-4 mr-2" /> Products</Button>
            <Button variant="outline" onClick={() => navigate("/customers")}><ShoppingCart className="h-4 w-4 mr-2" /> Customers</Button>
          </div>
        </>
      ) : null}
    </motion.div>
  );
}

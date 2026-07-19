import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Building2, PackageCheck, Clock, CheckCircle2, DollarSign, TrendingUp, ArrowRight, ShoppingCart } from "lucide-react";
import { procurementService, ProcurementDashboard } from "@/services/procurement";

export function ProcurementPage() {
  const navigate = useNavigate();
  const [dash, setDash] = useState<ProcurementDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const r = await procurementService.getDashboard(); setDash(r.data); } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Procurement</h1><p className="text-muted-foreground">Supplier & purchase management</p></div>
        <div className="flex gap-2">
          <Button onClick={() => navigate("/procurement/orders/new")}><ShoppingCart className="h-4 w-4 mr-2" /> New Order</Button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : dash ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Suppliers</CardTitle>
                <Building2 className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dash.activeSuppliers}<span className="text-sm text-muted-foreground">/{dash.totalSuppliers}</span></p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Pending Orders</CardTitle>
                <Clock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-amber-600">{dash.pendingOrders}</p>
                <p className="text-xs text-muted-foreground">{dash.receivingOrders} receiving</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Completed</CardTitle>
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-green-600">{dash.completedOrders}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Period Spend</CardTitle>
                <DollarSign className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">${dash.periodPurchases.toFixed(2)}</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/procurement/suppliers")}><Building2 className="h-4 w-4 mr-2" /> Suppliers</Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/procurement/orders")}><ShoppingCart className="h-4 w-4 mr-2" /> Purchase Orders</Button>
                <Button variant="outline" className="w-full justify-start" onClick={() => navigate("/procurement/payments")}><DollarSign className="h-4 w-4 mr-2" /> Payments</Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>Recent Orders</CardTitle></CardHeader>
              <CardContent>
                {dash.recentOrders.length > 0 ? dash.recentOrders.slice(0, 6).map((o: any) => (
                  <div key={o.id} className="flex items-center justify-between text-sm py-1.5 border-b last:border-0 cursor-pointer hover:bg-muted/50 rounded px-1" onClick={() => navigate(`/procurement/orders/${o.id}`)}>
                    <div><span className="font-medium">{o.orderNo}</span><span className="text-muted-foreground ml-2">{o.supplier?.name}</span></div>
                    <Badge variant={o.status === "COMPLETED" ? "default" : o.status === "DRAFT" ? "secondary" : o.status === "APPROVED" ? "outline" : "secondary"} className="text-xs">{o.status}</Badge>
                  </div>
                )) : <p className="text-sm text-muted-foreground text-center py-4">No orders yet</p>}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}
    </motion.div>
  );
}

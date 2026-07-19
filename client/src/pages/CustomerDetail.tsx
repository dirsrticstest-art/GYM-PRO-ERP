import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, ArrowLeft, ShoppingCart, Mail, Phone, MapPin } from "lucide-react";
import { storeService, CustomerItem } from "@/services/store";
import { format } from "date-fns";

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<CustomerItem | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try { const r = await storeService.getCustomer(id); setCustomer(r.data); } catch {} finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetch(); }, [fetch]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!customer) return <div className="text-center py-12 text-muted-foreground">Customer not found</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl mx-auto">
      <Button variant="ghost" onClick={() => navigate("/customers")}><ArrowLeft className="h-4 w-4 mr-2" /> Back to Customers</Button>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardContent className="pt-6 text-center space-y-3">
            <div className="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
              {customer.firstName[0]}{customer.lastName[0]}
            </div>
            <div>
              <h2 className="text-xl font-bold">{customer.firstName} {customer.lastName}</h2>
              <p className="text-sm text-muted-foreground">{customer.code}</p>
            </div>
            <div className="space-y-2 text-sm text-left">
              {customer.email && <div className="flex items-center gap-2"><Mail className="h-4 w-4 text-muted-foreground" />{customer.email}</div>}
              {customer.phone && <div className="flex items-center gap-2"><Phone className="h-4 w-4 text-muted-foreground" />{customer.phone}</div>}
              {customer.city && <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-muted-foreground" />{customer.city}</div>}
            </div>
            <Separator />
            <div className="grid grid-cols-2 gap-4 text-center">
              <div><p className="text-2xl font-bold">{customer.visitCount}</p><p className="text-xs text-muted-foreground">Visits</p></div>
              <div><p className="text-2xl font-bold">${customer.totalSpent.toFixed(2)}</p><p className="text-xs text-muted-foreground">Total Spent</p></div>
            </div>
            {customer.lastVisit && <p className="text-xs text-muted-foreground">Last visit: {format(new Date(customer.lastVisit), "MMM d, yyyy")}</p>}
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader><CardTitle className="flex items-center gap-2"><ShoppingCart className="h-5 w-5" /> Purchase History</CardTitle></CardHeader>
          <CardContent>
            {customer.sales && customer.sales.length > 0 ? (
              <div className="space-y-3">
                {customer.sales.map((sale: any) => (
                  <div key={sale.id} className="flex items-center justify-between p-3 rounded-lg border cursor-pointer hover:bg-muted/50" onClick={() => navigate(`/sales/${sale.id}`)}>
                    <div>
                      <p className="font-medium">{sale.invoiceNo}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(sale.createdAt), "MMM d, yyyy h:mm a")}</p>
                      <p className="text-xs text-muted-foreground">{sale.items?.length || 0} items</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">${sale.grandTotal.toFixed(2)}</p>
                      <Badge variant={sale.status === "COMPLETED" ? "default" : "destructive"} className="text-xs">{sale.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">No purchases yet</div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
}

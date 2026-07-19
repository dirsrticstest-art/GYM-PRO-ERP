import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Loader2, ArrowLeft, Printer, ClipboardList } from "lucide-react";
import { storeService, SaleSummary } from "@/services/store";
import { format } from "date-fns";

export function SaleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sale, setSale] = useState<SaleSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try { const r = await storeService.getSale(id); setSale(r.data); } catch {} finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetch(); }, [fetch]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!sale) return <div className="text-center py-12 text-muted-foreground">Sale not found</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/sales")}><ArrowLeft className="h-4 w-4 mr-2" /> Back to Sales</Button>
        <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" /> Print</Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">{sale.invoiceNo}</CardTitle>
              <p className="text-sm text-muted-foreground">{format(new Date(sale.createdAt), "MMMM d, yyyy h:mm a")}</p>
            </div>
            <Badge variant={sale.status === "COMPLETED" ? "default" : "destructive"} className="text-sm px-3 py-1">{sale.status}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {sale.customer && (
            <div className="text-sm"><span className="text-muted-foreground">Customer:</span> <span className="font-medium">{sale.customer.firstName} {sale.customer.lastName}</span></div>
          )}

          <div>
            <h3 className="font-semibold mb-2">Items</h3>
            <div className="space-y-2">
              {sale.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded bg-muted flex items-center justify-center text-sm">💪</div>
                    <div><p className="font-medium">{item.product.name}</p><p className="text-xs text-muted-foreground">{item.product.sku}</p></div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-muted-foreground">x{item.quantity}</span>
                    <span className="w-20 text-right">${item.total.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>${sale.subtotal.toFixed(2)}</span></div>
            {sale.discount > 0 && <div className="flex justify-between"><span className="text-muted-foreground">Discount</span><span className="text-destructive">-${sale.discount.toFixed(2)}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">Tax</span><span>${sale.tax.toFixed(2)}</span></div>
            <div className="flex justify-between text-lg font-bold"><span>Total</span><span>${sale.grandTotal.toFixed(2)}</span></div>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="text-sm"><span className="text-muted-foreground">Payment:</span> <Badge variant="secondary">{sale.paymentMethod}</Badge></div>
            {sale.payments && sale.payments.length > 0 && (
              <div className="text-sm text-muted-foreground">{sale.payments.length} payment(s)</div>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

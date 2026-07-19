import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { Loader2, ArrowLeft, CheckCircle, XCircle, Truck, DollarSign, RotateCcw } from "lucide-react";
import { procurementService, PurchaseOrder } from "@/services/procurement";
import { format } from "date-fns";

export function PurchaseOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState<PurchaseOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [receiveDialog, setReceiveDialog] = useState(false);
  const [receiveQtys, setReceiveQtys] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try { const r = await procurementService.getOrder(id); setOrder(r.data); } catch {} finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleApprove = async () => {
    if (!order) return;
    try {
      await procurementService.approveOrder(order.id, { status: "APPROVED" });
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); }
  };

  const handleReject = async () => {
    if (!order) return;
    const reason = prompt("Rejection reason:");
    try { await procurementService.approveOrder(order.id, { status: "REJECTED", rejectionReason: reason || undefined }); fetch(); } catch (e: any) { alert(e?.response?.data?.message); }
  };

  const handleReceive = async () => {
    if (!order) return;
    setSaving(true);
    try {
      const items = order.items.map((item) => ({ itemId: item.id, receivedQty: receiveQtys[item.id] ?? item.quantity - item.receivedQty }));
      await procurementService.receiveItems(order.id, { items });
      setReceiveDialog(false);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!order) return <div className="text-center py-12 text-muted-foreground">Order not found</div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <Button variant="ghost" onClick={() => navigate("/procurement/orders")}><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
        <div className="flex gap-2">
          {(order.status === "DRAFT" || order.status === "PENDING") && (
            <>
              <Button variant="default" onClick={handleApprove}><CheckCircle className="h-4 w-4 mr-2" /> Approve</Button>
              <Button variant="destructive" onClick={handleReject}><XCircle className="h-4 w-4 mr-2" /> Reject</Button>
            </>
          )}
          {(order.status === "APPROVED" || order.status === "ORDERED" || order.status === "RECEIVING") && (
            <Button onClick={() => { setReceiveDialog(true); const q: Record<string, number> = {}; order.items.forEach((item) => { q[item.id] = item.quantity - item.receivedQty; }); setReceiveQtys(q); }}>
              <Truck className="h-4 w-4 mr-2" /> Receive
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between"><CardTitle className="text-2xl">{order.orderNo}</CardTitle><Badge variant={order.status === "COMPLETED" ? "default" : order.status === "DRAFT" ? "secondary" : "outline"}>{order.status}</Badge></div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><span className="text-muted-foreground">Supplier:</span> <span className="font-medium">{order.supplier.name}</span></div>
              <div><span className="text-muted-foreground">Date:</span> {format(new Date(order.orderedAt), "MMM d, yyyy")}</div>
              <div><span className="text-muted-foreground">Payment:</span> <Badge variant="secondary">{order.paymentStatus}</Badge></div>
              <div><span className="text-muted-foreground">Paid:</span> ${order.paidAmount.toFixed(2)}</div>
            </div>
            {order.notes && <p className="text-sm">{order.notes}</p>}
            <Separator />
            <h3 className="font-semibold">Items</h3>
            <div className="space-y-2">{
              order.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-sm p-2 rounded bg-muted/30">
                  <div className="flex-1"><p className="font-medium">{item.product.name}</p><p className="text-xs text-muted-foreground">{item.product.sku}</p></div>
                  <div className="flex items-center gap-4">
                    <span className="text-muted-foreground">x{item.quantity}</span>
                    <span className="text-muted-foreground">Recv: {item.receivedQty}</span>
                    <span>${item.total.toFixed(2)}</span>
                  </div>
                </div>
              ))
            }</div>
            <Separator />
            <div className="space-y-1 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>${order.subtotal.toFixed(2)}</span></div><div className="flex justify-between"><span>Tax</span><span>${order.tax.toFixed(2)}</span></div><div className="flex justify-between font-bold text-base"><span>Total</span><span>${order.total.toFixed(2)}</span></div></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Timeline</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-primary" /><span>Created {format(new Date(order.orderedAt), "MMM d")}</span></div>
            {order.approvedAt && <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-green-500" /><span>Approved {format(new Date(order.approvedAt), "MMM d")}</span></div>}
            {order.receivedAt && <div className="flex items-center gap-2"><div className="h-2 w-2 rounded-full bg-blue-500" /><span>Received {format(new Date(order.receivedAt), "MMM d")}</span></div>}
            {order.payments && order.payments.length > 0 && <div className="pt-3"><p className="font-semibold mb-1">Payments</p>{order.payments.map((p: any) => <p key={p.id} className="text-xs">${p.amount} - {p.method}</p>)}</div>}
          </CardContent>
        </Card>
      </div>

      <Dialog open={receiveDialog} onOpenChange={setReceiveDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Receive Items</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between">
                <div className="flex-1"><p className="text-sm font-medium">{item.product.name}</p><p className="text-xs text-muted-foreground">Ordered: {item.quantity} | Received: {item.receivedQty}</p></div>
                <Input type="number" className="w-20" min="0" max={item.quantity - item.receivedQty} value={receiveQtys[item.id] ?? item.quantity - item.receivedQty}
                  onChange={(e) => setReceiveQtys((prev) => ({ ...prev, [item.id]: parseInt(e.target.value) || 0 }))} />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReceiveDialog(false)}>Cancel</Button>
            <Button onClick={handleReceive} disabled={saving}><Truck className="h-4 w-4 mr-2" /> Receive</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

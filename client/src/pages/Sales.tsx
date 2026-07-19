import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, RefreshCw, ChevronLeft, ChevronRight, Eye, RotateCcw, ClipboardList } from "lucide-react";
import { storeService, SaleSummary } from "@/services/store";
import { format } from "date-fns";

const statusColors: Record<string, string> = { COMPLETED: "default", REFUNDED: "destructive", CANCELLED: "secondary" };

export function SalesPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<SaleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundTarget, setRefundTarget] = useState<SaleSummary | null>(null);
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundReason, setRefundReason] = useState("");
  const [saving, setSaving] = useState(false);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const r = await storeService.listSales(params);
      setItems(r.data);
      setTotalPages(r.pagination.totalPages);
      setTotal(r.pagination.total);
    } catch {} finally { setLoading(false); }
  }, [search, page, statusFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleRefund = async () => {
    if (!refundTarget) return;
    setSaving(true);
    try {
      await storeService.refundSale(refundTarget.id, { amount: refundAmount, reason: refundReason });
      setRefundOpen(false);
      fetch();
    } catch (e: any) { alert(e?.response?.data?.message || "Refund failed"); } finally { setSaving(false); }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Sales</h1><p className="text-muted-foreground">{total} sales total</p></div>
        <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-10" placeholder="Search by invoice..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="All Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="REFUNDED">Refunded</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No sales found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-left py-3 px-2 font-medium">Invoice</th>
                    <th className="text-left py-3 px-2 font-medium">Date</th>
                    <th className="text-left py-3 px-2 font-medium hidden md:table-cell">Customer</th>
                    <th className="text-left py-3 px-2 font-medium hidden lg:table-cell">Payment</th>
                    <th className="text-right py-3 px-2 font-medium">Items</th>
                    <th className="text-right py-3 px-2 font-medium">Total</th>
                    <th className="text-right py-3 px-2 font-medium">Status</th>
                    <th className="text-right py-3 px-2 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((sale) => (
                    <tr key={sale.id} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-2 font-medium">{sale.invoiceNo}</td>
                      <td className="py-3 px-2 text-muted-foreground">{format(new Date(sale.createdAt), "MMM d, h:mm a")}</td>
                      <td className="py-3 px-2 hidden md:table-cell">{sale.customer ? `${sale.customer.firstName} ${sale.customer.lastName}` : "-"}</td>
                      <td className="py-3 px-2 hidden lg:table-cell"><Badge variant="secondary">{sale.paymentMethod}</Badge></td>
                      <td className="py-3 px-2 text-right">{sale.items.length}</td>
                      <td className="py-3 px-2 text-right font-medium">${sale.grandTotal.toFixed(2)}</td>
                      <td className="py-3 px-2 text-right"><Badge variant={statusColors[sale.status] as any || "secondary"}>{sale.status}</Badge></td>
                      <td className="py-3 px-2 text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/sales/${sale.id}`)}><Eye className="h-4 w-4" /></Button>
                          {sale.status === "COMPLETED" && (
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { setRefundTarget(sale); setRefundAmount(sale.grandTotal); setRefundOpen(true); }}>
                              <RotateCcw className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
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

      <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Refund Sale</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Invoice: {refundTarget?.invoiceNo}</p>
            <div><label className="text-sm font-medium">Refund Amount</label><Input type="number" step="0.01" value={refundAmount} onChange={(e) => setRefundAmount(parseFloat(e.target.value) || 0)} /></div>
            <div><label className="text-sm font-medium">Reason</label><Input value={refundReason} onChange={(e) => setRefundReason(e.target.value)} placeholder="Optional reason" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRefundOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleRefund} disabled={saving || refundAmount <= 0}>{saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null} Process Refund</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, RefreshCw, ChevronLeft, ChevronRight, Plus, Eye, ShoppingCart } from "lucide-react";
import { procurementService, PurchaseOrder } from "@/services/procurement";
import { format } from "date-fns";

const statusColors: Record<string, string> = { DRAFT: "secondary", PENDING: "outline", APPROVED: "default", REJECTED: "destructive", ORDERED: "default", RECEIVING: "warning", COMPLETED: "default", CANCELLED: "secondary" };

export function PurchaseOrdersPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const params: any = { page, limit: 20 }; if (search) params.search = search; if (statusFilter) params.status = statusFilter; const r = await procurementService.listOrders(params); setItems(r.data); setTotalPages(r.pagination.totalPages); setTotal(r.pagination.total); } catch {} finally { setLoading(false); }
  }, [search, page, statusFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Purchase Orders</h1><p className="text-muted-foreground">{total} orders</p></div>
        <Button onClick={() => navigate("/procurement/orders/new")}><Plus className="h-4 w-4 mr-2" /> New Order</Button>
      </div>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex gap-3">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Search by order #..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
            <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="ORDERED">Ordered</SelectItem>
                <SelectItem value="RECEIVING">Receiving</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4" /></Button>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          : items.length === 0 ? <div className="text-center py-12 text-muted-foreground">No orders found</div>
          : <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b text-muted-foreground">
                <th className="text-left py-3 px-2 font-medium">Order #</th><th className="text-left py-3 px-2 font-medium hidden md:table-cell">Supplier</th>
                <th className="text-right py-3 px-2 font-medium">Items</th><th className="text-right py-3 px-2 font-medium">Total</th>
                <th className="text-right py-3 px-2 font-medium hidden md:table-cell">Date</th><th className="text-right py-3 px-2 font-medium">Status</th>
                <th className="text-right py-3 px-2 font-medium">Payment</th><th className="text-right py-3 px-2 font-medium"></th>
              </tr></thead>
              <tbody>{items.map((o) => (
                <tr key={o.id} className="border-b hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/procurement/orders/${o.id}`)}>
                  <td className="py-3 px-2 font-medium">{o.orderNo}</td>
                  <td className="py-3 px-2 hidden md:table-cell">{o.supplier?.name || "-"}</td>
                  <td className="py-3 px-2 text-right">{o._count?.items || 0}</td>
                  <td className="py-3 px-2 text-right font-medium">${o.total.toFixed(2)}</td>
                  <td className="py-3 px-2 text-right hidden md:table-cell text-muted-foreground">{format(new Date(o.orderedAt), "MMM d")}</td>
                  <td className="py-3 px-2 text-right"><Badge variant={(statusColors[o.status] || "secondary") as any}>{o.status}</Badge></td>
                  <td className="py-3 px-2 text-right"><Badge variant="secondary">{o.paymentStatus}</Badge></td>
                  <td className="py-3 px-2 text-right"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); navigate(`/procurement/orders/${o.id}`); }}><Eye className="h-4 w-4" /></Button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>}
          {totalPages > 1 && <div className="flex items-center justify-between pt-4"><p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p><div className="flex gap-2">...pagination...</div></div>}
        </CardContent>
      </Card>
    </motion.div>
  );
}

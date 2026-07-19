import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Search, Plus, RefreshCw, ChevronLeft, ChevronRight, Edit2, Trash2, TrendingUp } from "lucide-react";
import { accountingService, Income } from "@/services/accounting";
import { format } from "date-fns";

export function IncomesPage() {
  const [items, setItems] = useState<Income[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Income | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ category: "SALES", amount: 0, description: "", receivedFrom: "", method: "CASH", notes: "" });

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const params: any = { page, limit: 20 }; if (search) params.search = search; const r = await accountingService.listIncome(params); setItems(r.data); setTotalPages(r.pagination.totalPages); setTotal(r.pagination.total); setTotalAmount(r.data.reduce((s: number, i: Income) => s + i.amount, 0)); } catch {} finally { setLoading(false); }
  }, [search, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const handleSave = async () => {
    setSaving(true);
    try { if (editing) await accountingService.updateIncome(editing.id, form); else await accountingService.createIncome(form); setDialogOpen(false); fetch(); } catch (e: any) { alert(e?.response?.data?.message || "Failed"); } finally { setSaving(false); }
  };
  const handleDelete = async (id: string) => { if (!window.confirm("Delete?")) return; try { await accountingService.deleteIncome(id); fetch(); } catch {} };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Income</h1><p className="text-muted-foreground">{total} records · ${totalAmount.toFixed(2)} total</p></div>
        <Button onClick={() => { setEditing(null); setForm({ category: "SALES", amount: 0, description: "", receivedFrom: "", method: "CASH", notes: "" }); setDialogOpen(true); }}><Plus className="h-4 w-4 mr-2" /> Add Income</Button>
      </div>
      <Card>
        <CardHeader className="pb-3"><div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" /><Input className="pl-10" placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div></CardHeader>
        <CardContent>
          {loading ? <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
          : items.length === 0 ? <div className="text-center py-12 text-muted-foreground">No income records</div>
          : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-muted-foreground"><th className="text-left py-3 px-2">Date</th><th className="text-left py-3 px-2">Category</th><th className="text-left py-3 px-2 hidden md:table-cell">From</th><th className="text-right py-3 px-2">Amount</th><th className="text-right py-3 px-2 hidden md:table-cell">Method</th><th className="text-right py-3 px-2">Status</th><th className="text-right py-3 px-2"></th></tr></thead>
            <tbody>{items.map((item) => (<tr key={item.id} className="border-b hover:bg-muted/50">
              <td className="py-3 px-2 text-muted-foreground">{format(new Date(item.incomeDate), "MMM d, yyyy")}</td>
              <td className="py-3 px-2">{item.category}</td>
              <td className="py-3 px-2 hidden md:table-cell text-muted-foreground">{item.receivedFrom || "-"}</td>
              <td className="py-3 px-2 text-right font-medium text-green-600">+${item.amount.toFixed(2)}</td>
              <td className="py-3 px-2 text-right hidden md:table-cell"><Badge variant="secondary">{item.method}</Badge></td>
              <td className="py-3 px-2 text-right"><Badge variant={item.status === "RECEIVED" ? "default" : "secondary"}>{item.status}</Badge></td>
              <td className="py-3 px-2 text-right"><div className="flex justify-end gap-1"><Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(item); setForm({ category: item.category, amount: item.amount, description: item.description || "", receivedFrom: item.receivedFrom || "", method: item.method, notes: item.notes || "" }); setDialogOpen(true); }}><Edit2 className="h-4 w-4" /></Button><Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(item.id)}><Trash2 className="h-4 w-4" /></Button></div></td>
            </tr>))}</tbody></table></div>}
          {totalPages > 1 && <div className="flex items-center justify-between pt-4"><p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p><div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft className="h-4 w-4" /></Button><Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}><ChevronRight className="h-4 w-4" /></Button></div></div>}
        </CardContent>
      </Card>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>{editing ? "Edit Income" : "Add Income"}</DialogTitle></DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="text-sm font-medium">Category *</label>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="SALES">Sales</SelectItem><SelectItem value="MEMBERSHIPS">Memberships</SelectItem><SelectItem value="TRAINING">Training</SelectItem><SelectItem value="PRODUCTS">Products</SelectItem><SelectItem value="OTHER">Other</SelectItem></SelectContent></Select></div>
            <div><label className="text-sm font-medium">Amount *</label><Input type="number" step="0.01" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: parseFloat(e.target.value) || 0 }))} /></div>
            <div className="col-span-2"><label className="text-sm font-medium">Description</label><Input value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Received From</label><Input value={form.receivedFrom} onChange={(e) => setForm((f) => ({ ...f, receivedFrom: e.target.value }))} /></div>
            <div><label className="text-sm font-medium">Method</label>
              <Select value={form.method} onValueChange={(v) => setForm((f) => ({ ...f, method: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="CASH">Cash</SelectItem><SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem><SelectItem value="VISA">Visa</SelectItem><SelectItem value="WALLET">Wallet</SelectItem></SelectContent></Select></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button><Button onClick={handleSave} disabled={saving || !form.category || form.amount <= 0}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { membershipsService, CouponItem } from "@/services/memberships";
import { Plus, Pencil, Trash2, RefreshCw, Loader2, Tag, DollarSign, Calendar, CheckCircle, XCircle, Percent, Copy, Users } from "lucide-react";

export function CouponsPage() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<CouponItem | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = { code: "", description: "", type: "PERCENTAGE", value: 10, minPurchase: 0, maxDiscount: "", usageLimit: "", isActive: true, startsAt: "", expiresAt: "" };
  const [form, setForm] = useState(emptyForm);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try { const r = await membershipsService.listCoupons(); setCoupons(r.data as CouponItem[]); } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCoupons(); }, [fetchCoupons]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (c: CouponItem) => {
    setEditing(c);
    setForm({ code: c.code, description: c.description || "", type: c.type, value: c.value, minPurchase: c.minPurchase, maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "", usageLimit: c.usageLimit ? String(c.usageLimit) : "", isActive: c.isActive, startsAt: c.startsAt ? new Date(c.startsAt).toISOString().slice(0, 16) : "", expiresAt: c.expiresAt ? new Date(c.expiresAt).toISOString().slice(0, 16) : "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        code: form.code, description: form.description || undefined, type: form.type, value: form.value,
        minPurchase: form.minPurchase || undefined, maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined, isActive: form.isActive,
        startsAt: form.startsAt || undefined, expiresAt: form.expiresAt || undefined,
      };
      if (editing) {
        await membershipsService.updateCoupon(editing.id, payload as any);
      } else {
        await membershipsService.createCoupon(payload);
      }
      setDialogOpen(false); fetchCoupons();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this coupon?")) return;
    try { await membershipsService.deleteCoupon(id); fetchCoupons(); } catch {}
  };

  const copyCode = async (code: string) => {
    try { await navigator.clipboard.writeText(code); } catch {}
  };

  const now = new Date();

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Coupons</h1>
          <p className="text-muted-foreground">{coupons.length} coupons</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchCoupons} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> New Coupon</Button>
        </div>
      </div>

      {loading ? (
        <Card><CardContent className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">Loading coupons...</p></CardContent></Card>
      ) : coupons.length === 0 ? (
        <Card><CardContent className="py-16 text-center"><Tag className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-2 text-sm text-muted-foreground">No coupons yet</p><Button className="mt-4" onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Create Coupon</Button></CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => {
            const expired = c.expiresAt && new Date(c.expiresAt) < now;
            const notStarted = c.startsAt && new Date(c.startsAt) > now;
            const isUsable = c.isActive && !expired && !notStarted && (!c.usageLimit || c.usedCount < c.usageLimit);
            return (
              <Card key={c.id} className={cn("relative transition-all hover:shadow-md", !isUsable && "opacity-60")}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Tag className="h-4 w-4 text-primary" />
                      <code className="rounded bg-primary/5 px-2 py-0.5 text-sm font-mono">{c.code}</code>
                    </CardTitle>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => copyCode(c.code)}><Copy className="h-3 w-3" /></Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center gap-2 text-lg font-bold">
                    {c.type === "PERCENTAGE" ? <><Percent className="h-5 w-5 text-primary" /> {c.value}% off</> : <><DollarSign className="h-5 w-5 text-primary" /> ${c.value} off</>}
                  </div>
                  {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
                  <Separator />
                  <div className="flex flex-wrap gap-2 text-[10px] text-muted-foreground">
                    {c.minPurchase > 0 && <Badge variant="outline" className="text-[10px]">Min ${c.minPurchase}</Badge>}
                    {c.maxDiscount && <Badge variant="outline" className="text-[10px]">Max ${c.maxDiscount}</Badge>}
                    {c.usageLimit && <Badge variant="outline" className="text-[10px]">{c.usedCount}/{c.usageLimit} used</Badge>}
                  </div>
                  <div className="flex items-center gap-1">
                    {!c.isActive && <Badge variant="outline" className="text-[10px] border-slate-500 text-slate-500">Inactive</Badge>}
                    {expired && <Badge variant="outline" className="text-[10px] border-red-500 text-red-500">Expired</Badge>}
                    {notStarted && <Badge variant="outline" className="text-[10px] border-amber-500 text-amber-500">Scheduled</Badge>}
                    {isUsable && <Badge variant="outline" className="text-[10px] border-emerald-500 text-emerald-500">Active</Badge>}
                  </div>
                  {c.startsAt && <p className="text-[10px] text-muted-foreground">From {new Date(c.startsAt).toLocaleDateString()}{c.expiresAt ? ` to ${new Date(c.expiresAt).toLocaleDateString()}` : ""}</p>}
                  <div className="flex items-center gap-2 pt-1">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(c)}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
                    </Button>
                    <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleDelete(c.id)}>
                      <Trash2 className="mr-1 h-3 w-3" /> Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>{editing ? "Edit Coupon" : "New Coupon"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Code *</Label><Input value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="e.g. SUMMER20" /></div>
              <div className="grid gap-2">
                <Label>Type</Label>
                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}>
                  <option value="PERCENTAGE">Percentage</option>
                  <option value="FIXED">Fixed Amount</option>
                </select>
              </div>
            </div>
            <div className="grid gap-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Value *</Label>
                <Input type="number" min={0} step={form.type === "PERCENTAGE" ? "1" : "0.01"} value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) }))} />
                <p className="text-[10px] text-muted-foreground">{form.type === "PERCENTAGE" ? "e.g. 20 = 20% off" : "e.g. 10 = $10 off"}</p>
              </div>
              <div className="grid gap-2">
                <Label>Min Purchase ($)</Label>
                <Input type="number" min={0} step="0.01" value={form.minPurchase} onChange={(e) => setForm((f) => ({ ...f, minPurchase: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Max Discount ($)</Label>
                <Input type="number" min={0} step="0.01" value={form.maxDiscount} onChange={(e) => setForm((f) => ({ ...f, maxDiscount: e.target.value }))} placeholder="No limit" />
              </div>
              <div className="grid gap-2">
                <Label>Usage Limit</Label>
                <Input type="number" min={0} value={form.usageLimit} onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))} placeholder="Unlimited" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Start Date</Label><Input type="datetime-local" value={form.startsAt} onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Expiry Date</Label><Input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} /></div>
            </div>
            <div className="flex items-center gap-2">
              <Label>Active</Label>
              <Button type="button" variant={form.isActive ? "default" : "outline"} size="sm" onClick={() => setForm((f) => ({ ...f, isActive: !f.isActive }))}>
                {form.isActive ? <CheckCircle className="mr-1 h-4 w-4" /> : <XCircle className="mr-1 h-4 w-4" />}
                {form.isActive ? "Active" : "Inactive"}
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.code || form.value <= 0}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{editing ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

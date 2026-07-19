import { useState, useEffect } from "react";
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
import { membershipsService, PlanItem } from "@/services/memberships";
import { Plus, Pencil, Trash2, RefreshCw, Loader2, CreditCard, Users, DollarSign, Calendar, CheckCircle, XCircle, Archive } from "lucide-react";

export function MembershipPlansPage() {
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PlanItem | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = { name: "", description: "", durationDays: 30, price: 0, discountPrice: "", maxMembers: "", features: "", isActive: true };
  const [form, setForm] = useState(emptyForm);

  const fetchPlans = async () => {
    setLoading(true);
    try { const r = await membershipsService.listPlans(true); setPlans(r.data as PlanItem[]); } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchPlans(); }, []);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };

  const openEdit = (p: PlanItem) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description || "", durationDays: p.durationDays, price: p.price, discountPrice: p.discountPrice ? String(p.discountPrice) : "", maxMembers: p.maxMembers ? String(p.maxMembers) : "", features: p.features || "", isActive: p.isActive });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        name: form.name, description: form.description || undefined, durationDays: form.durationDays,
        price: form.price, discountPrice: form.discountPrice ? Number(form.discountPrice) : undefined,
        maxMembers: form.maxMembers ? Number(form.maxMembers) : undefined, features: form.features || undefined,
        isActive: form.isActive,
      };
      if (editing) {
        await membershipsService.updatePlan(editing.id, payload as any);
      } else {
        await membershipsService.createPlan(payload);
      }
      setDialogOpen(false); fetchPlans();
    } catch {} finally { setSaving(false); }
  };

  const handleArchive = async (id: string) => {
    if (!window.confirm("Archive this plan? It will be hidden from new assignments.")) return;
    try { await membershipsService.archivePlan(id); fetchPlans(); } catch {}
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Membership Plans</h1>
          <p className="text-muted-foreground">{plans.length} plans</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchPlans} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> New Plan</Button>
        </div>
      </div>

      {loading ? (
        <Card><CardContent className="py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">Loading plans...</p></CardContent></Card>
      ) : plans.length === 0 ? (
        <Card><CardContent className="py-16 text-center"><CreditCard className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-2 text-sm text-muted-foreground">No plans yet</p><Button className="mt-4" onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Create Plan</Button></CardContent></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((p) => {
            const bestPrice = p.discountPrice ?? p.price;
            return (
              <Card key={p.id} className={cn("relative overflow-hidden transition-all hover:shadow-md", !p.isActive && "opacity-60")}>
                {p.discountPrice && <div className="absolute right-2 top-2"><Badge className="bg-primary text-[10px]">SALE</Badge></div>}
                {!p.isActive && <div className="absolute left-2 top-2"><Badge variant="outline" className="text-[10px] border-amber-500 text-amber-500 bg-amber-500/10">ARCHIVED</Badge></div>}
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{p.name}</CardTitle>
                  <p className="text-xs text-muted-foreground">{p.description || "No description"}</p>
                </CardHeader>
                <CardContent>
                  <div className="mb-3">
                    <span className="text-3xl font-bold">${bestPrice}</span>
                    {p.discountPrice && <span className="ml-2 text-sm text-muted-foreground line-through">${p.price}</span>}
                    <span className="ml-1 text-xs text-muted-foreground">/ {p.durationDays}d</span>
                  </div>
                  <Separator className="mb-3" />
                  <div className="space-y-2 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2"><Calendar className="h-3.5 w-3.5" /> {p.durationDays} days</div>
                    {p.maxMembers && <div className="flex items-center gap-2"><Users className="h-3.5 w-3.5" /> Max {p.maxMembers} active</div>}
                    <div className="flex items-center gap-2"><Users className="h-3.5 w-3.5" /> {p.activeMembers || 0} active members</div>
                  </div>
                  {p.features && (
                    <>
                      <Separator className="my-3" />
                      <p className="text-xs text-muted-foreground whitespace-pre-line">{p.features}</p>
                    </>
                  )}
                  <div className="mt-4 flex items-center gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => openEdit(p)}>
                      <Pencil className="mr-1 h-3 w-3" /> Edit
                    </Button>
                    {p.isActive && (
                      <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => handleArchive(p.id)}>
                        <Archive className="mr-1 h-3 w-3" /> Archive
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Plan" : "New Plan"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Plan Name *</Label>
              <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="e.g. Monthly Premium" />
            </div>
            <div className="grid gap-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Duration (days) *</Label>
                <Input type="number" min={1} value={form.durationDays} onChange={(e) => setForm((f) => ({ ...f, durationDays: Number(e.target.value) }))} />
              </div>
              <div className="grid gap-2">
                <Label>Price ($) *</Label>
                <Input type="number" min={0} step="0.01" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>Discount Price (optional)</Label>
                <Input type="number" min={0} step="0.01" value={form.discountPrice} onChange={(e) => setForm((f) => ({ ...f, discountPrice: e.target.value }))} placeholder="Leave empty for no discount" />
              </div>
              <div className="grid gap-2">
                <Label>Max Active Members</Label>
                <Input type="number" min={0} value={form.maxMembers} onChange={(e) => setForm((f) => ({ ...f, maxMembers: e.target.value }))} placeholder="Unlimited" />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>Features (one per line)</Label>
              <Textarea value={form.features} onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))} rows={3} placeholder="e.g. Full gym access&#10;Free classes&#10;Locker included" />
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
            <Button onClick={handleSave} disabled={saving || !form.name || form.durationDays < 1 || form.price < 0}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

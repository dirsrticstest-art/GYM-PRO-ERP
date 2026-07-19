import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { membershipsService, PlanItem, CouponItem } from "@/services/memberships";
import { membersService } from "@/services/members";
import { Loader2, CreditCard, User, Search, X, CheckCircle, Percent, DollarSign, Calendar } from "lucide-react";

export function NewMembershipPage() {
  const navigate = useNavigate();
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    memberId: "", planId: "", startDate: new Date().toISOString().slice(0, 10),
    amountPaid: 0, discount: 0, tax: 0, totalAmount: 0, couponCode: "",
    notes: "", paymentMethod: "CASH",
  });
  const [couponInfo, setCouponInfo] = useState<{ code: string; discount: number } | null>(null);
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    membershipsService.listPlans(true).then((r) => setPlans(r.data as PlanItem[])).catch(() => {});
  }, []);

  const searchMembers = async (q: string) => {
    setMemberSearch(q);
    if (q.length < 1) return setMembers([]);
    try {
      const r = await membersService.list({ search: q, limit: 5 });
      setMembers(r.data as any[]);
    } catch {}
  };

  const handleCouponValidate = async () => {
    if (!form.couponCode) return setCouponInfo(null);
    setValidating(true);
    try {
      const r = await membershipsService.validateCoupon(form.couponCode, form.totalAmount || undefined);
      setCouponInfo({ code: form.couponCode, discount: r.data.calculatedDiscount });
    } catch {
      setCouponInfo(null);
    } finally { setValidating(false); }
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      const res = await membershipsService.create({
        memberId: form.memberId, planId: form.planId,
        startDate: form.startDate || undefined,
        amountPaid: form.amountPaid || undefined,
        discount: form.discount || undefined,
        tax: form.tax || undefined,
        totalAmount: form.totalAmount,
        paymentMethod: form.paymentMethod,
        couponCode: form.couponCode || undefined,
        notes: form.notes || undefined,
      });
      navigate(`/memberships/${res.data.id}`);
    } catch {} finally { setSaving(false); }
  };

  const selectedPlan = plans.find((p) => p.id === form.planId);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Assign Membership</h1>
        <p className="text-muted-foreground">Assign a new membership to a member</p>
      </div>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4 text-primary" /> Select Member</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search members by name or phone..." value={memberSearch} onChange={(e) => searchMembers(e.target.value)} />
          </div>
          {members.length > 0 && (
            <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-1">
              {members.map((member: any) => (
                <button key={member.id} type="button" onClick={() => { setForm((f) => ({ ...f, memberId: member.id })); setMembers([]); setMemberSearch(`${member.firstName} ${member.lastName}`); }}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-[10px] text-primary">{member.firstName[0]}{member.lastName[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{member.firstName} {member.lastName}</p>
                    <p className="text-[10px] text-muted-foreground">{member.email || member.phone} · #{member.memberId}</p>
                  </div>
                  {form.memberId === member.id && <CheckCircle className="ml-auto h-4 w-4 text-primary" />}
                </button>
              ))}
            </div>
          )}
          {form.memberId && <Badge variant="outline" className="text-emerald-500 border-emerald-500">Member selected</Badge>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><CreditCard className="h-4 w-4 text-primary" /> Plan & Dates</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Plan *</Label>
            <Select value={form.planId} onValueChange={(v) => {
              const plan = plans.find((p) => p.id === v);
              setForm((f) => ({ ...f, planId: v, totalAmount: plan ? plan.discountPrice ?? plan.price : 0 }));
            }}>
              <SelectTrigger><SelectValue placeholder="Select a plan" /></SelectTrigger>
              <SelectContent>
                {plans.filter((p) => p.isActive).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name} - ${(p.discountPrice ?? p.price).toFixed(2)} / {p.durationDays}d
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedPlan && (
            <div className="rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
              <p>{selectedPlan.name} · {selectedPlan.durationDays} days · ${(selectedPlan.discountPrice ?? selectedPlan.price).toFixed(2)}</p>
              {selectedPlan.features && <p className="mt-1 whitespace-pre-line">{selectedPlan.features}</p>}
            </div>
          )}
          <div className="grid gap-2">
            <Label>Start Date</Label>
            <Input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-base"><DollarSign className="h-4 w-4 text-primary" /> Pricing</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2"><Label>Total Amount *</Label><Input type="number" min={0} step="0.01" value={form.totalAmount} onChange={(e) => setForm((f) => ({ ...f, totalAmount: Number(e.target.value) }))} /></div>
            <div className="grid gap-2"><Label>Amount Paid</Label><Input type="number" min={0} step="0.01" value={form.amountPaid} onChange={(e) => setForm((f) => ({ ...f, amountPaid: Number(e.target.value) }))} /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2"><Label>Discount</Label><Input type="number" min={0} step="0.01" value={form.discount} onChange={(e) => setForm((f) => ({ ...f, discount: Number(e.target.value) }))} /></div>
            <div className="grid gap-2"><Label>Tax</Label><Input type="number" min={0} step="0.01" value={form.tax} onChange={(e) => setForm((f) => ({ ...f, tax: Number(e.target.value) }))} /></div>
          </div>

          <Separator />
          <div className="grid gap-2">
            <Label>Coupon Code</Label>
            <div className="flex items-center gap-2">
              <Input value={form.couponCode} onChange={(e) => setForm((f) => ({ ...f, couponCode: e.target.value }))} placeholder="e.g. SUMMER20" />
              <Button variant="outline" size="sm" onClick={handleCouponValidate} disabled={validating || !form.couponCode}>
                {validating ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
              </Button>
            </div>
            {couponInfo && (
              <p className="flex items-center gap-1 text-xs text-emerald-500">
                <CheckCircle className="h-3 w-3" /> {couponInfo.code}: ${couponInfo.discount} discount applied
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label>Payment Method</Label>
            <Select value={form.paymentMethod} onValueChange={(v) => setForm((f) => ({ ...f, paymentMethod: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="CASH">Cash</SelectItem>
                <SelectItem value="CARD">Card</SelectItem>
                <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                <SelectItem value="ONLINE">Online</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} rows={2} /></div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-2">
        <Button variant="outline" onClick={() => navigate("/memberships")}>Cancel</Button>
        <Button onClick={handleCreate} disabled={saving || !form.memberId || !form.planId || form.totalAmount < 0}>
          {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Assign Membership
        </Button>
      </div>
    </motion.div>
  );
}

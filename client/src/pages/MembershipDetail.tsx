import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { membershipsService, MembershipDetail, PlanItem, PaymentRecord } from "@/services/memberships";
import {
  Loader2, ArrowLeft, CreditCard, Calendar, Clock, DollarSign, Snowflake, RotateCcw, Ban, ArrowUp, ArrowDown,
  User, Mail, Phone, MapPin, CheckCircle, XCircle, AlertTriangle, RefreshCw, Receipt, Hash, FileText, Info,
} from "lucide-react";

const statusColors: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  EXPIRED: "bg-red-500/10 text-red-500 border-red-500/20",
  FROZEN: "bg-blue-500/10 text-blue-500 border-blue-500/20",
  PENDING: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  CANCELLED: "bg-slate-500/10 text-slate-500 border-slate-500/20",
  UPGRADED: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  DOWNGRADED: "bg-orange-500/10 text-orange-500 border-orange-500/20",
};

export function MembershipDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [membership, setMembership] = useState<MembershipDetail | null>(null);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialogs
  const [renewOpen, setRenewOpen] = useState(false);
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Renew form
  const [renewForm, setRenewForm] = useState({ planId: "", amountPaid: 0, totalAmount: 0, paymentMethod: "CASH", notes: "" });

  // Freeze form
  const [freezeForm, setFreezeForm] = useState({ frozenDays: 7, reason: "" });

  // Cancel form
  const [cancelReason, setCancelReason] = useState("");

  // Upgrade form
  const [upgradeForm, setUpgradeForm] = useState({ newPlanId: "", amountPaid: 0, paymentMethod: "CASH", notes: "" });

  // Payment form
  const [paymentForm, setPaymentForm] = useState({ amount: 0, method: "CASH", reference: "", notes: "" });

  const fetchData = async () => {
    if (!id) return;
    try {
      const [mRes, pRes, payRes] = await Promise.all([
        membershipsService.getById(id),
        membershipsService.listPlans(true),
        membershipsService.listPayments(id),
      ]);
      setMembership(mRes.data as MembershipDetail);
      setPlans(pRes.data as PlanItem[]);
      setPayments(payRes.data as PaymentRecord[]);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleRenew = async () => {
    setSaving(true);
    try {
      await membershipsService.renew(id!, { ...renewForm, planId: renewForm.planId || membership!.planId });
      setRenewOpen(false); fetchData();
    } catch {} finally { setSaving(false); }
  };

  const handleFreeze = async () => {
    setSaving(true);
    try { await membershipsService.freeze(id!, freezeForm); setFreezeOpen(false); fetchData(); } catch {} finally { setSaving(false); }
  };

  const handleUnfreeze = async () => {
    if (!confirm("Unfreeze this membership?")) return;
    setSaving(true);
    try { await membershipsService.unfreeze(id!); fetchData(); } catch {} finally { setSaving(false); }
  };

  const handleCancel = async () => {
    setSaving(true);
    try { await membershipsService.cancel(id!, cancelReason || undefined); setCancelOpen(false); fetchData(); } catch {} finally { setSaving(false); }
  };

  const handleUpgrade = async () => {
    setSaving(true);
    try {
      await membershipsService.upgrade(id!, { newPlanId: upgradeForm.newPlanId, amountPaid: upgradeForm.amountPaid || undefined, paymentMethod: upgradeForm.paymentMethod, notes: upgradeForm.notes || undefined });
      setUpgradeOpen(false); fetchData();
    } catch {} finally { setSaving(false); }
  };

  const handleAddPayment = async () => {
    setSaving(true);
    try { await membershipsService.addPayment(id!, paymentForm); setPaymentOpen(false); fetchData(); } catch {} finally { setSaving(false); }
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!membership) return <div className="py-20 text-center text-muted-foreground">Membership not found</div>;

  const m = membership;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/memberships")}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{m.member.firstName} {m.member.lastName}</h1>
              <Badge variant="outline" className={cn("text-xs", statusColors[m.status])}>{m.status}</Badge>
            </div>
            <p className="text-sm text-muted-foreground">{m.plan.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Member Info */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4 text-primary" /> Member</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary/10 text-primary">{m.member.firstName[0]}{m.member.lastName[0]}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{m.member.firstName} {m.member.lastName}</p>
                <p className="text-xs text-muted-foreground">#{m.member.memberId}</p>
              </div>
            </div>
            <Separator />
            {m.member.email && <div className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-muted-foreground" /> {m.member.email}</div>}
            <div className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" /> {m.member.phone}</div>
            <Link to={`/members/${m.member.id}`}><Button variant="outline" size="sm" className="w-full mt-2">View Profile</Button></Link>
          </CardContent>
        </Card>

        {/* Plan Info */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><CreditCard className="h-4 w-4 text-primary" /> Plan</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-lg font-bold">{m.plan.name}</p>
            <div className="flex items-center gap-2 text-sm"><Calendar className="h-4 w-4 text-muted-foreground" /> {m.plan.durationDays} days</div>
            <div className="flex items-center gap-2 text-sm"><DollarSign className="h-4 w-4 text-muted-foreground" /> ${m.plan.price.toFixed(2)}</div>
            {m.couponCode && (
              <div className="rounded-md bg-primary/5 px-3 py-2 text-xs">
                Coupon: <strong>{m.couponCode}</strong> (${m.couponDiscount} off)
              </div>
            )}
          </CardContent>
        </Card>

        {/* Billing Info */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><DollarSign className="h-4 w-4 text-primary" /> Billing</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between text-sm"><span>Total</span><span className="font-bold">${m.totalAmount.toFixed(2)}</span></div>
            <div className="flex items-center justify-between text-sm"><span>Paid</span><span className="text-emerald-500">${m.amountPaid.toFixed(2)}</span></div>
            {m.discount > 0 && <div className="flex items-center justify-between text-sm"><span>Discount</span><span className="text-amber-500">-${m.discount.toFixed(2)}</span></div>}
            {m.tax > 0 && <div className="flex items-center justify-between text-sm"><span>Tax</span><span>${m.tax.toFixed(2)}</span></div>}
            <Separator />
            <Badge variant="outline" className="w-full justify-center">
              Payment: {m.paymentStatus}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Timeline & Actions */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-primary" /> Membership Period</CardTitle>
          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" disabled={m.status !== "ACTIVE" && m.status !== "FROZEN"} onClick={() => setRenewOpen(true)}>
              <RefreshCw className="mr-1 h-3.5 w-3.5" /> Renew
            </Button>
            <Button variant="outline" size="sm" disabled={m.status !== "ACTIVE"} onClick={() => setFreezeOpen(true)}>
              <Snowflake className="mr-1 h-3.5 w-3.5" /> Freeze
            </Button>
            {m.status === "FROZEN" && (
              <Button variant="outline" size="sm" onClick={handleUnfreeze} disabled={saving}>
                <RotateCcw className="mr-1 h-3.5 w-3.5" /> Unfreeze
              </Button>
            )}
            <Button variant="outline" size="sm" disabled={m.status !== "ACTIVE"} onClick={() => setUpgradeOpen(true)}>
              <ArrowUp className="mr-1 h-3.5 w-3.5" /> Upgrade
            </Button>
            <Button variant="outline" size="sm" disabled={m.status !== "ACTIVE" && m.status !== "FROZEN"} onClick={() => navigate(`/memberships/new?memberId=${m.memberId}&planId=${m.planId}`)}>
              <ArrowDown className="mr-1 h-3.5 w-3.5" /> Downgrade
            </Button>
            <Button variant="destructive" size="sm" disabled={m.status === "CANCELLED" || m.status === "EXPIRED"} onClick={() => setCancelOpen(true)}>
              <Ban className="mr-1 h-3.5 w-3.5" /> Cancel
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Start</p>
              <p className="font-medium text-sm">{new Date(m.startDate).toLocaleDateString()}</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">End</p>
              <p className="font-medium text-sm">{new Date(m.endDate).toLocaleDateString()}</p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Remaining</p>
              <p className={cn("font-medium text-sm", m.status === "ACTIVE" ? "text-emerald-500" : m.status === "FROZEN" ? "text-blue-500" : m.status === "EXPIRED" ? "text-red-500" : "")}>
                {m.remainingDays > 0 ? `${m.remainingDays} days` : "Expired"}
              </p>
            </div>
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="text-xs text-muted-foreground">Status</p>
              <p className="font-medium text-sm">{m.status}</p>
            </div>
          </div>
          {m.frozenAt && (
            <div className="mt-3 rounded-md bg-blue-500/5 p-3 text-xs text-blue-500">
              Frozen on {new Date(m.frozenAt).toLocaleDateString()} until {m.frozenUntil ? new Date(m.frozenUntil).toLocaleDateString() : "N/A"}
            </div>
          )}
          {m.previousMembership && (
            <div className="mt-3 rounded-md bg-purple-500/5 p-3 text-xs text-purple-500">
              Upgraded from {m.previousMembership.plan.name}
            </div>
          )}
          {m.notes && (
            <div className="mt-3 rounded-md bg-muted/50 p-3 text-xs text-muted-foreground">
              <strong>Notes:</strong> {m.notes}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payments */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base"><Receipt className="h-4 w-4 text-primary" /> Payments</CardTitle>
          <Button variant="outline" size="sm" onClick={() => setPaymentOpen(true)}>
            <DollarSign className="mr-1 h-3.5 w-3.5" /> Add Payment
          </Button>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No payments recorded</p>
          ) : (
            <div className="space-y-2">
              {payments.map((pmt) => (
                <div key={pmt.id} className="flex items-center justify-between rounded-lg border px-4 py-2">
                  <div className="flex items-center gap-3">
                    <div className="rounded-full bg-emerald-500/10 p-1.5"><DollarSign className="h-4 w-4 text-emerald-500" /></div>
                    <div>
                      <p className="text-sm font-medium">${pmt.amount.toFixed(2)}</p>
                      <p className="text-[10px] text-muted-foreground">{pmt.method} {pmt.reference && `· ${pmt.reference}`}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">{new Date(pmt.paidAt).toLocaleDateString()}</p>
                    <Badge variant="outline" className={cn("text-[10px]", pmt.status === "COMPLETED" ? "border-emerald-500 text-emerald-500" : "border-amber-500 text-amber-500")}>{pmt.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Renew Dialog */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Renew Membership</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Plan</Label>
              <Select value={renewForm.planId || m.planId} onValueChange={(v) => setRenewForm((f) => ({ ...f, planId: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {plans.filter((p) => p.isActive).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} - ${(p.discountPrice ?? p.price).toFixed(2)} / {p.durationDays}d</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Amount Paid</Label><Input type="number" min={0} step="0.01" value={renewForm.amountPaid} onChange={(e) => setRenewForm((f) => ({ ...f, amountPaid: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Total</Label><Input type="number" min={0} step="0.01" value={renewForm.totalAmount} onChange={(e) => setRenewForm((f) => ({ ...f, totalAmount: Number(e.target.value) }))} /></div>
            </div>
            <div className="grid gap-2">
              <Label>Payment Method</Label>
              <Select value={renewForm.paymentMethod} onValueChange={(v) => setRenewForm((f) => ({ ...f, paymentMethod: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="CARD">Card</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2"><Label>Notes</Label><Input value={renewForm.notes} onChange={(e) => setRenewForm((f) => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenewOpen(false)}>Cancel</Button>
            <Button onClick={handleRenew} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Renew</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Freeze Dialog */}
      <Dialog open={freezeOpen} onOpenChange={setFreezeOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Freeze Membership</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Freeze Duration (days) *</Label>
              <Input type="number" min={1} max={90} value={freezeForm.frozenDays} onChange={(e) => setFreezeForm((f) => ({ ...f, frozenDays: Number(e.target.value) }))} />
            </div>
            <div className="grid gap-2">
              <Label>Reason</Label>
              <Textarea value={freezeForm.reason} onChange={(e) => setFreezeForm((f) => ({ ...f, reason: e.target.value }))} rows={2} placeholder="e.g. Medical leave" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFreezeOpen(false)}>Cancel</Button>
            <Button onClick={handleFreeze} disabled={saving || freezeForm.frozenDays < 1}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Freeze</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Cancel Membership</DialogTitle></DialogHeader>
          <div className="py-4">
            <div className="mb-4 rounded-md bg-amber-500/10 p-3 text-xs text-amber-500">
              <AlertTriangle className="mr-1 inline h-4 w-4" /> This will immediately end the membership. This action can be reverted by re-activating.
            </div>
            <div className="grid gap-2">
              <Label>Reason (optional)</Label>
              <Textarea value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} rows={2} placeholder="Why is this being cancelled?" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelOpen(false)}>Keep Active</Button>
            <Button variant="destructive" onClick={handleCancel} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Cancel Membership</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade Dialog */}
      <Dialog open={upgradeOpen} onOpenChange={setUpgradeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Upgrade Plan</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>New Plan *</Label>
              <Select value={upgradeForm.newPlanId} onValueChange={(v) => setUpgradeForm((f) => ({ ...f, newPlanId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select plan" /></SelectTrigger>
                <SelectContent>
                  {plans.filter((p) => p.isActive && p.price > m.plan.price).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name} - ${(p.discountPrice ?? p.price).toFixed(2)} / {p.durationDays}d</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Amount Paid</Label><Input type="number" min={0} step="0.01" value={upgradeForm.amountPaid} onChange={(e) => setUpgradeForm((f) => ({ ...f, amountPaid: Number(e.target.value) }))} /></div>
              <div className="grid gap-2">
                <Label>Payment Method</Label>
                <Select value={upgradeForm.paymentMethod} onValueChange={(v) => setUpgradeForm((f) => ({ ...f, paymentMethod: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                    <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                    <SelectItem value="ONLINE">Online</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2"><Label>Notes</Label><Input value={upgradeForm.notes} onChange={(e) => setUpgradeForm((f) => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUpgradeOpen(false)}>Cancel</Button>
            <Button onClick={handleUpgrade} disabled={saving || !upgradeForm.newPlanId}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Upgrade</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Payment Dialog */}
      <Dialog open={paymentOpen} onOpenChange={setPaymentOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Add Payment</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Amount *</Label>
              <Input type="number" min={0} step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm((f) => ({ ...f, amount: Number(e.target.value) }))} />
            </div>
            <div className="grid gap-2">
              <Label>Method</Label>
              <Select value={paymentForm.method} onValueChange={(v) => setPaymentForm((f) => ({ ...f, method: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="CARD">Card</SelectItem>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="ONLINE">Online</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2"><Label>Reference</Label><Input value={paymentForm.reference} onChange={(e) => setPaymentForm((f) => ({ ...f, reference: e.target.value }))} /></div>
            <div className="grid gap-2"><Label>Notes</Label><Input value={paymentForm.notes} onChange={(e) => setPaymentForm((f) => ({ ...f, notes: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentOpen(false)}>Cancel</Button>
            <Button onClick={handleAddPayment} disabled={saving || paymentForm.amount <= 0}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

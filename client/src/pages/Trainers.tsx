import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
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
import { trainersService, TrainerItem } from "@/services/trainers";
import { Plus, Search, X, ChevronLeft, ChevronRight, Loader2, RefreshCw, User, Star, Phone, Mail, Award, Calendar, Briefcase, DollarSign, Clock, Users, BarChart3, CheckCircle, XCircle } from "lucide-react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function TrainersPage() {
  const navigate = useNavigate();
  const [trainers, setTrainers] = useState<TrainerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specFilter, setSpecFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TrainerItem | null>(null);
  const [saving, setSaving] = useState(false);

  const emptyForm = {
    firstName: "", lastName: "", email: "", phone: "", specialization: "",
    certifications: "", bio: "", hourlyRate: "", commissionPct: 50,
    yearsOfExperience: "", maxClients: 20, employmentStatus: "ACTIVE",
  };
  const [form, setForm] = useState(emptyForm);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (specFilter) params.specialization = specFilter;
      const r = await trainersService.list(params);
      setTrainers(r.data as TrainerItem[]);
      setTotalPages(r.pagination.totalPages);
      setTotal(r.pagination.total);
    } catch {} finally { setLoading(false); }
  }, [search, specFilter, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (t: TrainerItem) => {
    setEditing(t);
    setForm({
      firstName: t.firstName, lastName: t.lastName, email: t.email || "", phone: t.phone || "",
      specialization: t.specialization || "", certifications: t.certifications || "",
      bio: t.bio || "", hourlyRate: t.hourlyRate ? String(t.hourlyRate) : "",
      commissionPct: t.commissionPct, yearsOfExperience: t.yearsOfExperience ? String(t.yearsOfExperience) : "",
      maxClients: t.maxClients, employmentStatus: t.employmentStatus,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: any = {
        firstName: form.firstName, lastName: form.lastName, email: form.email || undefined,
        phone: form.phone || undefined, specialization: form.specialization || undefined,
        certifications: form.certifications || undefined, bio: form.bio || undefined,
        hourlyRate: form.hourlyRate ? Number(form.hourlyRate) : undefined,
        commissionPct: form.commissionPct, yearsOfExperience: form.yearsOfExperience ? Number(form.yearsOfExperience) : undefined,
        maxClients: form.maxClients, employmentStatus: form.employmentStatus,
      };
      if (editing) { await trainersService.update(editing.id, payload); }
      else { await trainersService.create(payload); }
      setDialogOpen(false); fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete trainer "${name}"?`)) return;
    try { await trainersService.delete(id); fetch(); } catch {}
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Trainers</h1>
          <p className="text-muted-foreground">{total} trainers</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetch} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> Add Trainer</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg"><User className="h-5 w-5 text-primary" /> All Trainers</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search trainers..." className="pl-9" value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              {search && <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => { setSearch(""); setPage(1); }}><X className="h-4 w-4" /></button>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Trainer</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Specialization</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Rating</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Sessions</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Members</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">Loading...</p></td></tr>
                ) : trainers.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center"><User className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-2 text-sm text-muted-foreground">No trainers found</p></td></tr>
                ) : trainers.map((t, i) => (
                  <tr key={t.id} className={cn("border-b text-sm transition-colors hover:bg-muted/30", i % 2 === 0 && "bg-muted/10")}>
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/trainers/${t.id}`)} className="flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarFallback className="bg-primary/10 text-[10px] text-primary">{t.firstName[0]}{t.lastName[0]}</AvatarFallback>
                        </Avatar>
                        <div className="text-left">
                          <p className="font-medium text-sm">{t.firstName} {t.lastName}</p>
                          <p className="text-[10px] text-muted-foreground">{t.email || t.phone}</p>
                        </div>
                      </button>
                    </td>
                    <td className="hidden px-4 py-3 md:table-cell"><p className="text-xs">{t.specialization || "--"}</p></td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <span className="flex items-center gap-1 text-xs">{t.rating > 0 ? <><Star className="h-3 w-3 text-amber-500" /> {t.rating.toFixed(1)}</> : "N/A"}</span>
                    </td>
                    <td className="hidden px-4 py-3 lg:table-cell"><span className="text-xs">{t.totalSessions || 0}</span></td>
                    <td className="hidden px-4 py-3 lg:table-cell"><span className="text-xs">{t.activeMembers || 0}</span></td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={cn("text-[10px]", t.isActive ? "border-emerald-500 text-emerald-500" : "border-slate-500 text-slate-500")}>
                        {t.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/trainers/${t.id}`)}><Search className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(t)}><BarChart3 className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(t.id, `${t.firstName} ${t.lastName}`)}><X className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
        {totalPages > 1 && (
          <CardContent className="flex items-center justify-between border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage(p => Math.max(1, p - 1))}><ChevronLeft className="h-4 w-4" /></Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => { const s = Math.max(1, page - 2); const p = s + i; if (p > totalPages) return null; return <Button key={p} variant={p === page ? "default" : "outline"} size="icon" className="h-8 w-8" onClick={() => setPage(p)}>{p}</Button>; })}
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
            </div>
          </CardContent>
        )}
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit Trainer" : "New Trainer"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>First Name *</Label><Input value={form.firstName} onChange={(e) => setForm(f => ({ ...f, firstName: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Last Name *</Label><Input value={form.lastName} onChange={(e) => setForm(f => ({ ...f, lastName: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            </div>
            <div className="grid gap-2"><Label>Specialization</Label><Input value={form.specialization} onChange={(e) => setForm(f => ({ ...f, specialization: e.target.value }))} placeholder="e.g. Strength & Conditioning" /></div>
            <div className="grid gap-2"><Label>Certifications</Label><Input value={form.certifications} onChange={(e) => setForm(f => ({ ...f, certifications: e.target.value }))} placeholder="e.g. NASM-CPT, CSCS" /></div>
            <div className="grid gap-2"><Label>Bio</Label><Textarea value={form.bio} onChange={(e) => setForm(f => ({ ...f, bio: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2"><Label>Hourly Rate ($)</Label><Input type="number" min={0} value={form.hourlyRate} onChange={(e) => setForm(f => ({ ...f, hourlyRate: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Commission %</Label><Input type="number" min={0} max={100} value={form.commissionPct} onChange={(e) => setForm(f => ({ ...f, commissionPct: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Max Clients</Label><Input type="number" min={1} value={form.maxClients} onChange={(e) => setForm(f => ({ ...f, maxClients: Number(e.target.value) }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Years Experience</Label><Input type="number" min={0} value={form.yearsOfExperience} onChange={(e) => setForm(f => ({ ...f, yearsOfExperience: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Status</Label><Select value={form.employmentStatus} onValueChange={(v) => setForm(f => ({ ...f, employmentStatus: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem><SelectItem value="INACTIVE">Inactive</SelectItem>
                  <SelectItem value="ON_LEAVE">On Leave</SelectItem><SelectItem value="TERMINATED">Terminated</SelectItem>
                </SelectContent></Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.firstName || !form.lastName}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} {editing ? "Update" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

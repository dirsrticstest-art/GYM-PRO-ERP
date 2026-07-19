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
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { classesService, GymClassItem, ClassSessionItem } from "@/services/classes";
import { trainersService, TrainerItem } from "@/services/trainers";
import {
  Plus, Search, X, ChevronLeft, ChevronRight, Loader2, RefreshCw, Dumbbell, Users, Clock, Calendar,
  User, Edit3, Trash2, CheckCircle, XCircle, BookOpen, ArrowRight, Filter, Activity,
} from "lucide-react";

const catColors: Record<string, string> = {
  BODYBUILDING: "bg-red-500/10 text-red-500", CROSSFIT: "bg-orange-500/10 text-orange-500",
  HIIT: "bg-amber-500/10 text-amber-500", YOGA: "bg-emerald-500/10 text-emerald-500",
  CARDIO: "bg-blue-500/10 text-blue-500", ZUMBA: "bg-pink-500/10 text-pink-500",
  POWERLIFTING: "bg-purple-500/10 text-purple-500", PILATES: "bg-teal-500/10 text-teal-500",
  SPINNING: "bg-cyan-500/10 text-cyan-500", BOXING: "bg-red-500/10 text-red-500",
  DANCE: "bg-fuchsia-500/10 text-fuchsia-500",
};

export function ClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<GymClassItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Create/Edit dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<GymClassItem | null>(null);
  const [saving, setSaving] = useState(false);
  const emptyForm = { name: "", description: "", category: "OTHER", difficulty: "ALL_LEVELS", duration: 60, capacity: 20, maxWaitlist: 10, color: "" };
  const [form, setForm] = useState(emptyForm);

  // Session dialog
  const [sessionOpen, setSessionOpen] = useState(false);
  const [trainers, setTrainers] = useState<TrainerItem[]>([]);
  const [sessionForm, setSessionForm] = useState({ classId: "", trainerId: "", title: "", date: "", startTime: "", endTime: "", duration: 60, location: "", capacity: 20 });

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (categoryFilter) params.category = categoryFilter;
      const r = await classesService.list(params);
      setClasses(r.data as GymClassItem[]);
      setTotalPages(r.pagination.totalPages);
      setTotal(r.pagination.total);
    } catch {} finally { setLoading(false); }
  }, [search, categoryFilter, page]);

  useEffect(() => { fetch(); }, [fetch]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (c: GymClassItem) => {
    setEditing(c); setForm({ name: c.name, description: c.description || "", category: c.category, difficulty: c.difficulty, duration: c.duration, capacity: c.capacity, maxWaitlist: c.maxWaitlist, color: c.color || "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = { ...form, description: form.description || undefined, color: form.color || undefined };
      if (editing) { await classesService.update(editing.id, payload as any); }
      else { await classesService.create(payload as any); }
      setDialogOpen(false); fetch();
    } catch {} finally { setSaving(false); }
  };

  const openSession = async (classId: string) => {
    try { const r = await trainersService.list({ isActive: true, limit: 50 }); setTrainers(r.data as TrainerItem[]); } catch { setTrainers([]); }
    setSessionForm({ classId, trainerId: "", title: "", date: new Date().toISOString().slice(0, 10), startTime: "09:00", endTime: "10:00", duration: 60, location: "", capacity: 20 });
    setSessionOpen(true);
  };

  const handleCreateSession = async () => {
    setSaving(true);
    try {
      await classesService.createSession(sessionForm as any);
      setSessionOpen(false); fetch();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete class "${name}"?`)) return;
    try { await classesService.delete(id); fetch(); } catch {}
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-3xl font-bold tracking-tight">Group Classes</h1><p className="text-muted-foreground">{total} classes</p></div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetch} disabled={loading}><RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh</Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" /> New Class</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg"><Dumbbell className="h-5 w-5 text-primary" /> All Classes</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search classes..." className="pl-9" value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              {search && <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => { setSearch(""); setPage(1); }}><X className="h-4 w-4" /></button>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-3 font-medium">Class</th><th className="hidden px-4 py-3 font-medium sm:table-cell">Category</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Duration</th><th className="hidden px-4 py-3 font-medium lg:table-cell">Sessions</th>
                <th className="px-4 py-3 font-medium">Status</th><th className="px-4 py-3 font-medium">Actions</th>
              </tr></thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="px-4 py-16 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" /><p className="mt-2 text-sm text-muted-foreground">Loading...</p></td></tr>
                ) : classes.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-16 text-center"><Dumbbell className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-2 text-sm text-muted-foreground">No classes found</p></td></tr>
                ) : classes.map((c, i) => (
                  <tr key={c.id} className={cn("border-b text-sm transition-colors hover:bg-muted/30", i % 2 === 0 && "bg-muted/10")}>
                    <td className="px-4 py-3">
                      <button onClick={() => navigate(`/classes/${c.id}`)} className="flex items-center gap-3 text-left">
                        <div className={cn("flex h-8 w-8 items-center justify-center rounded-full", catColors[c.category] || "bg-muted")}><Dumbbell className="h-4 w-4" /></div>
                        <div><p className="font-medium text-sm">{c.name}</p><p className="text-[10px] text-muted-foreground">{c.difficulty.replace("_", " ")} · cap {c.capacity}</p></div>
                      </button>
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell"><Badge variant="outline" className={cn("text-[10px]", catColors[c.category])}>{c.category}</Badge></td>
                    <td className="hidden px-4 py-3 md:table-cell"><span className="text-xs">{c.duration} min</span></td>
                    <td className="hidden px-4 py-3 lg:table-cell"><span className="text-xs">{c._count?.sessions || 0}</span></td>
                    <td className="px-4 py-3"><Badge variant="outline" className={cn("text-[10px]", c.isActive ? "border-emerald-500 text-emerald-500" : "border-slate-500 text-slate-500")}>{c.isActive ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/classes/${c.id}`)}><Search className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}><Edit3 className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openSession(c.id)}><Calendar className="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(c.id, c.name)}><Trash2 className="h-3.5 w-3.5" /></Button>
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

      {/* Class Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editing ? "Edit Class" : "New Class"}</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2"><Label>Name *</Label><Input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} /></div>
            <div className="grid gap-2"><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm(f => ({ ...f, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                    {["BODYBUILDING","CROSSFIT","HIIT","YOGA","CARDIO","ZUMBA","POWERLIFTING","PILATES","SPINNING","BOXING","DANCE","OTHER"].map(cat => (
                      <SelectItem key={cat} value={cat}>{cat.charAt(0) + cat.slice(1).toLowerCase()}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2"><Label>Difficulty</Label>
                <Select value={form.difficulty} onValueChange={(v) => setForm(f => ({ ...f, difficulty: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger><SelectContent>
                    <SelectItem value="ALL_LEVELS">All Levels</SelectItem><SelectItem value="BEGINNER">Beginner</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediate</SelectItem><SelectItem value="ADVANCED">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="grid gap-2"><Label>Duration (min)</Label><Input type="number" min={1} value={form.duration} onChange={(e) => setForm(f => ({ ...f, duration: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Capacity</Label><Input type="number" min={1} value={form.capacity} onChange={(e) => setForm(f => ({ ...f, capacity: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Max Waitlist</Label><Input type="number" min={0} value={form.maxWaitlist} onChange={(e) => setForm(f => ({ ...f, maxWaitlist: Number(e.target.value) }))} /></div>
            </div>
            <div className="grid gap-2"><Label>Color (hex, optional)</Label><Input value={form.color} onChange={(e) => setForm(f => ({ ...f, color: e.target.value }))} placeholder="#FF5733" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving || !form.name}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{editing ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Session Dialog */}
      <Dialog open={sessionOpen} onOpenChange={setSessionOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Schedule Class Session</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2"><Label>Trainer *</Label>
              <Select value={sessionForm.trainerId} onValueChange={(v) => setSessionForm(f => ({ ...f, trainerId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select trainer" /></SelectTrigger>
                <SelectContent>{trainers.map((t) => (<SelectItem key={t.id} value={t.id}>{t.firstName} {t.lastName} {t.specialization && `(${t.specialization})`}</SelectItem>))}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Date</Label><Input type="date" value={sessionForm.date} onChange={(e) => setSessionForm(f => ({ ...f, date: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>Title (optional)</Label><Input value={sessionForm.title} onChange={(e) => setSessionForm(f => ({ ...f, title: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Start Time</Label><Input type="time" value={sessionForm.startTime} onChange={(e) => setSessionForm(f => ({ ...f, startTime: e.target.value }))} /></div>
              <div className="grid gap-2"><Label>End Time</Label><Input type="time" value={sessionForm.endTime} onChange={(e) => setSessionForm(f => ({ ...f, endTime: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2"><Label>Duration (min)</Label><Input type="number" min={1} value={sessionForm.duration} onChange={(e) => setSessionForm(f => ({ ...f, duration: Number(e.target.value) }))} /></div>
              <div className="grid gap-2"><Label>Capacity</Label><Input type="number" min={1} value={sessionForm.capacity} onChange={(e) => setSessionForm(f => ({ ...f, capacity: Number(e.target.value) }))} /></div>
            </div>
            <div className="grid gap-2"><Label>Location</Label><Input value={sessionForm.location} onChange={(e) => setSessionForm(f => ({ ...f, location: e.target.value }))} placeholder="e.g. Studio A" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSessionOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateSession} disabled={saving || !sessionForm.trainerId}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Schedule</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

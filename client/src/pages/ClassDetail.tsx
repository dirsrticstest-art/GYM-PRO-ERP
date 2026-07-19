import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { classesService, GymClassItem, ClassSessionItem } from "@/services/classes";
import { membersService } from "@/services/members";
import {
  Loader2, ArrowLeft, RefreshCw, Dumbbell, Users, Clock, Calendar, User, Star, MapPin, BookOpen,
  CheckCircle, XCircle, Plus, ChevronLeft, ChevronRight, Search, LogIn, Ban,
} from "lucide-react";

const catColors: Record<string, string> = {
  BODYBUILDING: "bg-red-500/10 text-red-500", CROSSFIT: "bg-orange-500/10 text-orange-500",
  HIIT: "bg-amber-500/10 text-amber-500", YOGA: "bg-emerald-500/10 text-emerald-500",
  CARDIO: "bg-blue-500/10 text-blue-500", ZUMBA: "bg-pink-500/10 text-pink-500",
  POWERLIFTING: "bg-purple-500/10 text-purple-500",
};

export function ClassDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [cls, setCls] = useState<(GymClassItem & { sessions: ClassSessionItem[] }) | null>(null);
  const [loading, setLoading] = useState(true);
  const fetch = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const r = await classesService.getById(id);
      setCls(r.data as any);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [id]);

  const handleBook = async (sessionId: string) => {
    try {
      const r = await classesService.bookSession(sessionId);
      if (r.success) fetch();
    } catch {}
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!cls) return <div className="py-20 text-center text-muted-foreground">Class not found</div>;

  const c = cls;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/classes")}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="flex items-center gap-3">
            <div className={cn("flex h-10 w-10 items-center justify-center rounded-full", catColors[c.category] || "bg-muted")}><Dumbbell className="h-5 w-5" /></div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{c.name}</h1>
                <Badge variant="outline" className={cn("text-xs", c.isActive ? "border-emerald-500 text-emerald-500" : "border-slate-500 text-slate-500")}>{c.isActive ? "Active" : "Inactive"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{c.category.replace("_", " ")} · {c.difficulty.replace("_", " ")}</p>
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={fetch}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Duration</p><p className="text-xl font-bold">{c.duration} min</p></div><Clock className="h-5 w-5 text-primary" /></CardContent></Card>
        <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Capacity</p><p className="text-xl font-bold">{c.capacity}</p></div><Users className="h-5 w-5 text-primary" /></CardContent></Card>
        <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Sessions</p><p className="text-xl font-bold">{c._count?.sessions || 0}</p></div><Calendar className="h-5 w-5 text-primary" /></CardContent></Card>
      </div>

      {c.description && <Card><CardContent className="p-4"><p className="text-sm text-muted-foreground">{c.description}</p></CardContent></Card>}

      <Card>
        <CardHeader><CardTitle className="text-base flex items-center gap-2"><Calendar className="h-4 w-4 text-primary" /> Upcoming Sessions</CardTitle></CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b text-left text-xs text-muted-foreground">
                <th className="px-4 py-3">Date</th><th className="px-4 py-3">Time</th><th className="hidden px-4 py-3 sm:table-cell">Trainer</th>
                <th className="px-4 py-3">Booked</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Action</th>
              </tr></thead>
              <tbody>
                {(!c.sessions || c.sessions.length === 0) ? (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-muted-foreground">No sessions scheduled</td></tr>
                ) : c.sessions.map((s) => (
                  <tr key={s.id} className="border-b text-sm hover:bg-muted/30">
                    <td className="px-4 py-3">{new Date(s.date).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-xs">{s.startTime} - {s.endTime}</td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      <span className="flex items-center gap-2"><Avatar className="h-6 w-6"><AvatarFallback className="text-[8px] bg-primary/10 text-primary">{s.trainer.firstName[0]}{s.trainer.lastName[0]}</AvatarFallback></Avatar>{s.trainer.firstName} {s.trainer.lastName}</span>
                    </td>
                    <td className="px-4 py-3 text-xs">{s.bookedCount}/{s.capacity}</td>
                    <td className="px-4 py-3">
                      <Badge variant="outline" className={cn("text-[10px]", s.status === "SCHEDULED" ? "border-blue-500 text-blue-500" : s.status === "ONGOING" ? "border-emerald-500 text-emerald-500" : s.status === "CANCELLED" ? "border-red-500 text-red-500" : "border-muted-foreground text-muted-foreground")}>{s.status}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {s.status === "SCHEDULED" && s.bookedCount < s.capacity && (
                        <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => handleBook(s.id)}><LogIn className="mr-1 h-3 w-3" /> Book</Button>
                      )}
                      {s.status === "SCHEDULED" && s.bookedCount >= s.capacity && (
                        <Button variant="outline" size="sm" className="h-7 text-xs text-amber-500" onClick={() => handleBook(s.id)}><Users className="mr-1 h-3 w-3" /> Waitlist</Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

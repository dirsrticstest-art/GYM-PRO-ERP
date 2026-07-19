import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { trainersService, TrainerDetail, TrainerStats, TrainerSessionItem } from "@/services/trainers";
import {
  Loader2, ArrowLeft, RefreshCw, User, Star, Phone, Mail, Award, Calendar, Briefcase, DollarSign, Clock, Users,
  BarChart3, CheckCircle, XCircle, TrendingUp, Activity, BookOpen, GraduationCap, MapPin, Hash, FileText,
} from "lucide-react";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function TrainerProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [trainer, setTrainer] = useState<TrainerDetail | null>(null);
  const [stats, setStats] = useState<TrainerStats | null>(null);
  const [sessions, setSessions] = useState<TrainerSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"sessions" | "members" | "schedule">("sessions");

  const fetch = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [tRes, sRes, sessRes] = await Promise.all([
        trainersService.getById(id),
        trainersService.getStats(id),
        trainersService.listSessions(id, { limit: 10 }),
      ]);
      setTrainer(tRes.data as TrainerDetail);
      setStats(sRes.data as TrainerStats);
      setSessions(sessRes.data as TrainerSessionItem[]);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetch(); }, [id]);

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!trainer) return <div className="py-20 text-center text-muted-foreground">Trainer not found</div>;

  const t = trainer;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/trainers")}><ArrowLeft className="h-5 w-5" /></Button>
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12"><AvatarFallback className="bg-primary/10 text-primary">{t.firstName[0]}{t.lastName[0]}</AvatarFallback></Avatar>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">{t.firstName} {t.lastName}</h1>
                <Badge variant="outline" className={cn("text-xs", t.isActive ? "border-emerald-500 text-emerald-500" : "border-slate-500 text-slate-500")}>{t.employmentStatus}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{t.specialization || "No specialization"}</p>
            </div>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={fetch}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Total Sessions</p><p className="text-2xl font-bold">{stats.totalSessions}</p></div><Activity className="h-5 w-5 text-primary" /></CardContent></Card>
          <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Completed</p><p className="text-2xl font-bold text-emerald-500">{stats.completedSessions}</p></div><CheckCircle className="h-5 w-5 text-emerald-500" /></CardContent></Card>
          <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Upcoming</p><p className="text-2xl font-bold text-blue-500">{stats.upcomingSessions}</p></div><Calendar className="h-5 w-5 text-blue-500" /></CardContent></Card>
          <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Rating</p><p className="text-2xl font-bold text-amber-500">{stats.rating > 0 ? stats.rating.toFixed(1) : "N/A"}</p></div><Star className="h-5 w-5 text-amber-500" /></CardContent></Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Info Card */}
        <Card><CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><User className="h-4 w-4 text-primary" /> Information</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {t.phone && <div className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-muted-foreground" /> {t.phone}</div>}
            {t.email && <div className="flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-muted-foreground" /> {t.email}</div>}
            {t.specialization && <div className="flex items-center gap-2 text-sm"><Award className="h-4 w-4 text-muted-foreground" /> {t.specialization}</div>}
            {t.certifications && <div className="flex items-center gap-2 text-sm"><GraduationCap className="h-4 w-4 text-muted-foreground" /> {t.certifications}</div>}
            {t.yearsOfExperience && <div className="flex items-center gap-2 text-sm"><Briefcase className="h-4 w-4 text-muted-foreground" /> {t.yearsOfExperience} years exp.</div>}
            {t.hourlyRate && <div className="flex items-center gap-2 text-sm"><DollarSign className="h-4 w-4 text-muted-foreground" /> ${t.hourlyRate}/hr</div>}
            {t.bio && <Separator />}
            {t.bio && <p className="text-xs text-muted-foreground">{t.bio}</p>}
          </CardContent>
        </Card>

        {/* Stats Detail */}
        <Card><CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><BarChart3 className="h-4 w-4 text-primary" /> Performance</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {stats && (<>
              <div className="flex justify-between text-sm"><span>Monthly Sessions</span><span className="font-bold">{stats.monthlySessions}</span></div>
              <div className="flex justify-between text-sm"><span>Cancelled</span><span className="text-red-500">{stats.cancelledSessions}</span></div>
              <div className="flex justify-between text-sm"><span>Active Members</span><span className="font-bold">{stats.activeMembers}</span></div>
              <Separator />
              <div className="flex justify-between text-sm"><span>Total Revenue</span><span className="font-bold">${stats.totalRevenue.toFixed(2)}</span></div>
              <div className="flex justify-between text-sm"><span>Commission</span><span className="font-bold">{t.commissionPct}%</span></div>
            </>)}
            <Separator />
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">Max Clients: {t.maxClients}</p>
              <p className="text-xs text-muted-foreground">Active Members: {trainer.assignedMembers?.length || 0}</p>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions / Schedule */}
        <Card><CardHeader className="pb-3"><CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4 text-primary" /> Weekly Schedule</CardTitle></CardHeader>
          <CardContent>
            {trainer.schedule && trainer.schedule.length > 0 ? (
              <div className="space-y-2">
                {trainer.schedule.map((s: any) => (
                  <div key={s.id} className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2 text-xs">
                    <span className="font-medium">{DAYS[s.dayOfWeek]}</span>
                    <span>{s.startTime} - {s.endTime}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">No schedule set</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabs: Sessions / Members / Schedule */}
      <Card>
        <CardHeader className="pb-0">
          <div className="flex items-center gap-2">
            {(["sessions", "members", "schedule"] as const).map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={cn("rounded-lg px-4 py-2 text-sm font-medium transition-colors", activeTab === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                {tab === "sessions" ? "Recent Sessions" : tab === "members" ? "Assigned Members" : "Full Schedule"}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {activeTab === "sessions" && (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b text-left text-xs text-muted-foreground"><th className="px-4 py-3">Member</th><th className="px-4 py-3">Date</th><th className="hidden px-4 py-3 sm:table-cell">Duration</th><th className="px-4 py-3">Status</th><th className="hidden px-4 py-3 md:table-cell">Type</th><th className="px-4 py-3">Price</th></tr></thead>
                <tbody>
                  {sessions.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">No sessions</td></tr>
                  ) : sessions.map((s) => (
                    <tr key={s.id} className="border-b text-sm hover:bg-muted/30"><td className="px-4 py-2">{s.member.firstName} {s.member.lastName}</td>
                      <td className="px-4 py-2 text-xs">{new Date(s.scheduledAt).toLocaleDateString()}</td>
                      <td className="hidden px-4 py-2 sm:table-cell text-xs">{s.duration}min</td>
                      <td className="px-4 py-2"><Badge variant="outline" className={cn("text-[10px]", s.status === "COMPLETED" ? "border-emerald-500 text-emerald-500" : s.status === "CANCELLED" ? "border-red-500 text-red-500" : "border-blue-500 text-blue-500")}>{s.status}</Badge></td>
                      <td className="hidden px-4 py-2 md:table-cell text-xs">{s.type}</td>
                      <td className="px-4 py-2 text-xs">${s.price?.toFixed(2) || "--"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {activeTab === "members" && (
            <div className="p-4">
              {trainer.assignedMembers && trainer.assignedMembers.length > 0 ? (
                <div className="space-y-2">
                  {trainer.assignedMembers.map((a: any) => (
                    <div key={a.id} className="flex items-center gap-3 rounded-lg border px-3 py-2">
                      <Avatar className="h-8 w-8"><AvatarFallback className="bg-primary/10 text-[10px] text-primary">{a.member.firstName[0]}{a.member.lastName[0]}</AvatarFallback></Avatar>
                      <div className="flex-1"><p className="text-sm font-medium">{a.member.firstName} {a.member.lastName}</p><p className="text-[10px] text-muted-foreground">{a.member.memberId}</p></div>
                      <Badge variant="outline" className="text-[10px]">{a.member.status}</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No assigned members</p>
              )}
            </div>
          )}
          {activeTab === "schedule" && (
            <div className="p-4">
              {trainer.schedule && trainer.schedule.length > 0 ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {trainer.schedule.map((s: any) => (
                    <div key={s.id} className="rounded-lg border p-3"><p className="text-sm font-medium">{DAYS[s.dayOfWeek]}</p><p className="text-xs text-muted-foreground">{s.startTime} - {s.endTime}</p></div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">No schedule defined</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

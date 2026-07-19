import { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { membersService, MemberDetail } from "@/services/members";
import {
  User,
  ArrowLeft,
  Pencil,
  Trash2,
  Loader2,
  AlertCircle,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Heart,
  Users,
  ShoppingCart,
  CalendarCheck,
  Dumbbell,
  Apple,
  Activity,
  Ruler,
  Weight,
  Thermometer,
  Smartphone,
  CreditCard,
  Clock,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

const statusColors: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  INACTIVE: "bg-slate-500/10 text-slate-500 border-slate-500/20",
  SUSPENDED: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  EXPIRED: "bg-red-500/10 text-red-500 border-red-500/20",
};

const tabs = ["Overview", "Payments", "Attendance", "Workout Plan", "Diet Plan"] as const;

export function MemberProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [member, setMember] = useState<MemberDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<string>("Overview");
  const [deleting, setDeleting] = useState(false);

  const fetchMember = () => {
    if (!id) return;
    setLoading(true);
    membersService
      .getById(id)
      .then((res) => setMember(res.data))
      .catch(() => setError("Member not found"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchMember(); }, [id]);

  const handleDelete = async () => {
    if (!member || !window.confirm(`Delete ${member.firstName} ${member.lastName}?`)) return;
    setDeleting(true);
    try {
      await membersService.delete(member.id);
      navigate("/members");
    } catch {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !member) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
          <p className="mt-2 text-lg font-medium">{error || "Member not found"}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/members")}>Back to Members</Button>
        </div>
      </div>
    );
  }

  const activeMembership = member.memberships.find((m) => m.status === "ACTIVE");
  const totalPaid = member.totalPaid;
  const lastStat = member.bodyStats[0];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/members")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Avatar className="h-14 w-14">
            <AvatarFallback className="bg-primary/10 text-lg text-primary">
              {member.firstName[0]}{member.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold">{member.firstName} {member.lastName}</h1>
              <Badge variant="outline" className={cn("text-[10px]", statusColors[member.status])}>
                {member.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">ID: {member.memberId} &middot; Joined {new Date(member.joinDate).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate(`/members/${member.id}/edit`)}>
            <Pencil className="mr-2 h-4 w-4" /> Edit
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
            {deleting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
            Delete
          </Button>
        </div>
      </div>

      <div className="flex gap-1 rounded-lg border bg-muted/30 p-1">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              activeTab === tab ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Overview" && (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-lg">Personal Details</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Email</p><p className="text-sm">{member.email || "N/A"}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm">{member.phone}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Date of Birth</p><p className="text-sm">{member.dateOfBirth ? new Date(member.dateOfBirth).toLocaleDateString() : "N/A"}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Users className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Gender</p><p className="text-sm capitalize">{member.gender?.toLowerCase() || "N/A"}</p></div>
              </div>
              <div className="flex items-center gap-3 sm:col-span-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Address</p><p className="text-sm">{member.address ? `${member.address}${member.city ? `, ${member.city}` : ""}${member.state ? `, ${member.state}` : ""}` : "N/A"}</p></div>
              </div>
            </CardContent>
            <Separator className="my-2" />
            <CardHeader><CardTitle className="text-lg">Emergency Contact</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3">
                <Heart className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Contact</p><p className="text-sm">{member.emergencyName || "N/A"}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Phone</p><p className="text-sm">{member.emergencyPhone || "N/A"}</p></div>
              </div>
              <div className="flex items-center gap-3">
                <Users className="h-4 w-4 text-muted-foreground" />
                <div><p className="text-xs text-muted-foreground">Relation</p><p className="text-sm">{member.emergencyRelation || "N/A"}</p></div>
              </div>
            </CardContent>
            {member.healthNotes && (
              <>
                <Separator className="my-2" />
                <CardHeader><CardTitle className="text-lg">Medical Notes</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm">{member.healthNotes}</p>
                </CardContent>
              </>
            )}
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">Body Stats</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3 text-center">
                  <Ruler className="mx-auto h-5 w-5 text-blue-500" />
                  <p className="mt-1 text-xs text-muted-foreground">Height</p>
                  <p className="text-lg font-bold">{member.height ? `${member.height} cm` : "N/A"}</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <Weight className="mx-auto h-5 w-5 text-emerald-500" />
                  <p className="mt-1 text-xs text-muted-foreground">Weight</p>
                  <p className="text-lg font-bold">{member.weight ? `${member.weight} kg` : "N/A"}</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <Activity className="mx-auto h-5 w-5 text-purple-500" />
                  <p className="mt-1 text-xs text-muted-foreground">BMI</p>
                  <p className="text-lg font-bold">{member.bmi?.toFixed(1) || "N/A"}</p>
                </div>
                <div className="rounded-lg border p-3 text-center">
                  <Thermometer className="mx-auto h-5 w-5 text-amber-500" />
                  <p className="mt-1 text-xs text-muted-foreground">Body Fat</p>
                  <p className="text-lg font-bold">{member.bodyFat ? `${member.bodyFat}%` : "N/A"}</p>
                </div>
              </div>
              {member.bodyStats.length > 1 && (
                <div>
                  <p className="mb-2 text-xs font-medium text-muted-foreground">History ({member.bodyStats.length} entries)</p>
                  <div className="space-y-1 max-h-[150px] overflow-y-auto">
                    {member.bodyStats.slice(0, 5).map((stat) => (
                      <div key={stat.id} className="flex items-center justify-between rounded bg-muted/30 px-2 py-1.5 text-xs">
                        <span>{new Date(stat.recordedAt).toLocaleDateString()}</span>
                        <span className="text-muted-foreground">
                          {stat.weight ? `${stat.weight}kg` : ""} {stat.bodyFat ? `| ${stat.bodyFat}%` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-lg">Quick Stats</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Total Visits</p>
                  <p className="text-xl font-bold">{member._count.attendances}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Total Paid</p>
                  <p className="text-xl font-bold text-emerald-500">${totalPaid.toFixed(2)}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Sessions</p>
                  <p className="text-xl font-bold">{member._count.trainerSessions}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Last Visit</p>
                  <p className="text-sm font-medium">{member.lastVisit ? new Date(member.lastVisit).toLocaleDateString() : "N/A"}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-2">
            <CardHeader><CardTitle className="text-lg">Membership</CardTitle></CardHeader>
            <CardContent>
              {activeMembership ? (
                <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{activeMembership.plan.name}</p>
                      <p className="text-sm text-muted-foreground">${activeMembership.totalAmount.toFixed(2)} - {activeMembership.paymentStatus}</p>
                    </div>
                    <Badge variant="success">{activeMembership.status}</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-4 text-sm">
                    <div><span className="text-muted-foreground">Start:</span> {new Date(activeMembership.startDate).toLocaleDateString()}</div>
                    <div><span className="text-muted-foreground">End:</span> {new Date(activeMembership.endDate).toLocaleDateString()}</div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No active membership</p>
              )}
              {member.memberships.length > 1 && (
                <div className="mt-3 space-y-2">
                  {member.memberships.slice(1, 3).map((ms) => (
                    <div key={ms.id} className="flex items-center justify-between rounded border px-3 py-2 text-sm">
                      <span>{ms.plan.name}</span>
                      <span className="text-xs text-muted-foreground">{ms.status} &middot; {new Date(ms.endDate).toLocaleDateString()}</span>
                    </div>
                  ))}
                </div>
              )}
              <Link to={`/memberships`} className="mt-3 flex items-center gap-1 text-xs text-muted-foreground hover:text-primary">
                View all memberships <ChevronRight className="h-3 w-3" />
              </Link>
            </CardContent>
          </Card>

          {member.workoutPlans.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Dumbbell className="h-5 w-5 text-primary" /> Workout Plan</CardTitle></CardHeader>
              <CardContent>
                {member.workoutPlans.map((wp) => (
                  <div key={wp.id} className="space-y-2">
                    <p className="font-medium">{wp.name}</p>
                    {wp.exercises.slice(0, 4).map((ex) => (
                      <div key={ex.id} className="flex items-center justify-between rounded bg-muted/30 px-2 py-1.5 text-xs">
                        <span>{ex.exercise.name}</span>
                        <span className="text-muted-foreground">{ex.sets}x{ex.reps}{ex.weight ? ` @${ex.weight}kg` : ""}</span>
                      </div>
                    ))}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {member.dietPlans.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Apple className="h-5 w-5 text-primary" /> Diet Plan</CardTitle></CardHeader>
              <CardContent>
                {member.dietPlans.map((dp) => (
                  <div key={dp.id} className="space-y-1">
                    <p className="font-medium">{dp.name}</p>
                    <p className="text-xs text-muted-foreground">{dp.goal || "General"} {dp.calories ? `| ${dp.calories} cal` : ""}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {activeTab === "Payments" && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><CreditCard className="h-5 w-5 text-primary" /> Payment History</CardTitle></CardHeader>
          <CardContent>
            {member.memberships.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No payments recorded</p>
            ) : (
              <div className="space-y-3">
                {member.memberships.flatMap((m) =>
                  m.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg border p-3">
                      <div>
                        <p className="text-sm font-medium">${p.amount.toFixed(2)}</p>
                        <p className="text-xs text-muted-foreground">{p.method} &middot; {new Date(p.paidAt).toLocaleDateString()}</p>
                      </div>
                      <Badge variant={p.status === "COMPLETED" ? "success" : "secondary"} className="text-[10px]">{p.status}</Badge>
                    </div>
                  )),
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "Attendance" && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><CalendarCheck className="h-5 w-5 text-primary" /> Attendance History</CardTitle></CardHeader>
          <CardContent>
            {member.attendances.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No attendance records</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="px-3 py-2 font-medium">Date</th>
                      <th className="px-3 py-2 font-medium">Check In</th>
                      <th className="px-3 py-2 font-medium">Check Out</th>
                      <th className="px-3 py-2 font-medium">Type</th>
                    </tr>
                  </thead>
                  <tbody>
                    {member.attendances.map((a) => (
                      <tr key={a.id} className="border-b text-sm">
                        <td className="px-3 py-2">{new Date(a.checkIn).toLocaleDateString()}</td>
                        <td className="px-3 py-2">{new Date(a.checkIn).toLocaleTimeString()}</td>
                        <td className="px-3 py-2">{a.checkOut ? new Date(a.checkOut).toLocaleTimeString() : "N/A"}</td>
                        <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{a.type}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "Workout Plan" && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Dumbbell className="h-5 w-5 text-primary" /> Workout Plans</CardTitle></CardHeader>
          <CardContent>
            {member.workoutPlans.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No workout plans assigned</p>
            ) : (
              member.workoutPlans.map((wp) => (
                <div key={wp.id} className="mb-4 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{wp.name}</p>
                      <p className="text-xs text-muted-foreground">{wp.description || ""} {wp.difficulty && `| ${wp.difficulty}`}</p>
                    </div>
                    <Badge variant={wp.isActive ? "success" : "secondary"}>{wp.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                  <Separator className="my-3" />
                  <div className="space-y-2">
                    {wp.exercises.map((ex, i) => (
                      <div key={ex.id} className="flex items-center justify-between rounded bg-muted/20 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">{i + 1}.</span>
                          <span className="text-sm font-medium">{ex.exercise.name}</span>
                          <span className="text-xs text-muted-foreground">({ex.exercise.muscleGroup || "General"})</span>
                        </div>
                        <span className="text-xs font-medium">{ex.sets} sets x {ex.reps} reps{ex.weight ? ` @ ${ex.weight}kg` : ""}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === "Diet Plan" && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2 text-lg"><Apple className="h-5 w-5 text-primary" /> Diet Plans</CardTitle></CardHeader>
          <CardContent>
            {member.dietPlans.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">No diet plans assigned</p>
            ) : (
              member.dietPlans.map((dp) => (
                <div key={dp.id} className="mb-3 rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{dp.name}</p>
                    <Badge variant={dp.isActive ? "success" : "secondary"}>{dp.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-3 text-center text-sm">
                    <div className="rounded bg-muted/30 p-2">
                      <p className="text-xs text-muted-foreground">Goal</p>
                      <p className="font-medium">{dp.goal || "General"}</p>
                    </div>
                    <div className="rounded bg-muted/30 p-2">
                      <p className="text-xs text-muted-foreground">Calories</p>
                      <p className="font-medium">{dp.calories || "N/A"}</p>
                    </div>
                    <div className="rounded bg-muted/30 p-2">
                      <p className="text-xs text-muted-foreground">Status</p>
                      <p className="font-medium capitalize">{dp.isActive ? "Active" : "Inactive"}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </motion.div>
  );
}

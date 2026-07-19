import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { membershipsService, MembershipItem, PlanItem } from "@/services/memberships";
import { membersService } from "@/services/members";
import {
  CreditCard, Plus, Search, X, ChevronLeft, ChevronRight, SlidersHorizontal, RefreshCw, Filter, Loader2, Users, DollarSign, Calendar, Snowflake, RotateCcw, Ban, ArrowUpDown, AlertTriangle, CheckCircle, Clock, ArrowUp, ArrowDown,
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

const paymentStatusColors: Record<string, string> = {
  PAID: "bg-emerald-500/10 text-emerald-500",
  PARTIAL: "bg-amber-500/10 text-amber-500",
  PENDING: "bg-slate-500/10 text-slate-500",
  OVERDUE: "bg-red-500/10 text-red-500",
};

export function MembershipsPage() {
  const navigate = useNavigate();
  const [memberships, setMemberships] = useState<MembershipItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [planFilter, setPlanFilter] = useState("");

  const fetchMemberships = useCallback(async () => {
    setLoading(true);
    try {
      const res = await membershipsService.list({
        search: search || undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        planId: planFilter || undefined,
        page, limit: 20,
      });
      setMemberships(res.data as MembershipItem[]);
      setTotalPages(res.pagination.totalPages);
      setTotal(res.pagination.total);
    } catch {} finally { setLoading(false); }
  }, [search, statusFilter, planFilter, page]);

  useEffect(() => { fetchMemberships(); }, [fetchMemberships]);

  useEffect(() => {
    membershipsService.listPlans(true).then((r) => setPlans(r.data)).catch(() => {});
  }, []);

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this membership? This action cannot be undone.")) return;
    try { await membershipsService.delete(id); fetchMemberships(); } catch {}
  };

  const now = new Date();

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Memberships</h1>
          <p className="text-muted-foreground">{total} total memberships</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/membership-plans">
            <Button variant="outline" size="sm"><CreditCard className="mr-2 h-4 w-4" /> Plans</Button>
          </Link>
          <Link to="/coupons">
            <Button variant="outline" size="sm"><DollarSign className="mr-2 h-4 w-4" /> Coupons</Button>
          </Link>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
            <SlidersHorizontal className="mr-2 h-4 w-4" /> Filters
          </Button>
          <Button variant="outline" size="sm" onClick={fetchMemberships} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button asChild>
            <Link to="/memberships/new"><Plus className="mr-2 h-4 w-4" /> Assign</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="h-5 w-5 text-primary" /> Memberships
            </CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search by member name..." className="pl-9" value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              {search && <button className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                onClick={() => { setSearch(""); setPage(1); }}><X className="h-4 w-4" /></button>}
            </div>
          </div>
        </CardHeader>

        {showFilters && (
          <CardContent className="border-b pb-4">
            <div className="flex flex-wrap items-center gap-4">
              <Filter className="h-4 w-4 text-muted-foreground" />
              {["ALL", "ACTIVE", "EXPIRED", "FROZEN", "PENDING", "CANCELLED"].map((s) => (
                <button key={s} onClick={() => { setStatusFilter(s); setPage(1); }}
                  className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    statusFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80")}>
                  {s === "ALL" ? "All" : s.charAt(0) + s.slice(1).toLowerCase()}</button>
              ))}
              <Separator orientation="vertical" className="h-6" />
              {plans.map((p) => (
                <button key={p.id} onClick={() => { setPlanFilter(planFilter === p.id ? "" : p.id); setPage(1); }}
                  className={cn("rounded-full px-3 py-1 text-xs font-medium transition-colors",
                    planFilter === p.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80")}>
                  {p.name}</button>
              ))}
            </div>
          </CardContent>
        )}

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Status</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Payment</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Period</th>
                  <th className="px-4 py-3 font-medium">Remaining</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">Loading memberships...</p>
                  </td></tr>
                ) : memberships.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center">
                    <CreditCard className="mx-auto h-10 w-10 text-muted-foreground/40" />
                    <p className="mt-2 text-sm text-muted-foreground">No memberships found</p>
                  </td></tr>
                ) : memberships.map((m, i) => {
                  const endDate = new Date(m.endDate);
                  const isExpired = endDate < now;
                  return (
                    <tr key={m.id} className={cn("border-b text-sm transition-colors hover:bg-muted/30", i % 2 === 0 && "bg-muted/10")}>
                      <td className="px-4 py-3">
                        <Link to={`/memberships/${m.id}`} className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-primary/10 text-[10px] text-primary">
                              {m.member.firstName[0]}{m.member.lastName[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-sm">{m.member.firstName} {m.member.lastName}</p>
                            <p className="text-[10px] text-muted-foreground">{m.member.email || m.member.phone}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm font-medium">{m.plan.name}</p>
                        <p className="text-[10px] text-muted-foreground">${m.totalAmount.toFixed(2)}</p>
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <Badge variant="outline" className={cn("text-[10px]", statusColors[m.status])}>{m.status}</Badge>
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <Badge variant="outline" className={cn("text-[10px]", paymentStatusColors[m.paymentStatus])}>{m.paymentStatus}</Badge>
                      </td>
                      <td className="hidden px-4 py-3 lg:table-cell">
                        <p className="text-xs text-muted-foreground">
                          {new Date(m.startDate).toLocaleDateString()} - {new Date(m.endDate).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {isExpired || m.status === "EXPIRED" ? (
                          <span className="flex items-center gap-1 text-xs text-red-500"><AlertTriangle className="h-3 w-3" /> Expired</span>
                        ) : m.status === "FROZEN" ? (
                          <span className="flex items-center gap-1 text-xs text-blue-500"><Snowflake className="h-3 w-3" /> Frozen</span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs text-emerald-500">
                            <Clock className="h-3 w-3" /> {m.remainingDays}d
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/memberships/${m.id}`)}>
                            <Search className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(m.id)}>
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>

        {totalPages > 1 && (
          <CardContent className="flex items-center justify-between border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">Page {page} of {totalPages} ({total} memberships)</p>
            <div className="flex items-center gap-1">
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const start = Math.max(1, page - 2); const p = start + i;
                if (p > totalPages) return null;
                return <Button key={p} variant={p === page ? "default" : "outline"} size="icon" className="h-8 w-8" onClick={() => setPage(p)}>{p}</Button>;
              })}
              <Button variant="outline" size="icon" className="h-8 w-8" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        )}
      </Card>
    </motion.div>
  );
}

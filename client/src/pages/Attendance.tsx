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
import { attendanceService, AttendanceRecord, TodayData, SearchResult } from "@/services/attendance";
import {
  CalendarCheck, User, Search, X, ChevronLeft, ChevronRight, RefreshCw, Loader2, ArrowUpFromLine, ArrowDownToLine,
  Users, Clock, LogIn, LogOut, Snowflake, AlertTriangle, Ban, QrCode, Barcode, Camera, Fingerprint,
  CheckCircle, XCircle, Timer, BarChart3, TrendingUp, DoorOpen, Sunrise, Sunset, ListFilter, Hash,
} from "lucide-react";

const verificationMethodColors: Record<string, string> = {
  QR: "bg-violet-500/10 text-violet-500", BARCODE: "bg-blue-500/10 text-blue-500",
  MANUAL: "bg-amber-500/10 text-amber-500", FACE_ID: "bg-emerald-500/10 text-emerald-500",
  CARD: "bg-cyan-500/10 text-cyan-500",
};

export function AttendancePage() {
  const navigate = useNavigate();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [todayData, setTodayData] = useState<TodayData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [tab, setTab] = useState<"list" | "today" | "inside">("today");

  // Check-In Dialog
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkInSearch, setCheckInSearch] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [selectedMember, setSelectedMember] = useState<SearchResult | null>(null);
  const [checkInMethod, setCheckInMethod] = useState("MANUAL");
  const [checkInNotes, setCheckInNotes] = useState("");
  const [checkingIn, setCheckingIn] = useState(false);

  // Check-Out Dialog
  const [checkOutOpen, setCheckOutOpen] = useState(false);
  const [checkOutMember, setCheckOutMember] = useState<SearchResult | null>(null);
  const [checkOutNotes, setCheckOutNotes] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === "today") {
        const res = await attendanceService.getToday();
        setTodayData(res.data);
      } else if (tab === "inside") {
        const res = await attendanceService.getCurrentInside();
        setRecords(res.data as AttendanceRecord[]);
        setTotal(res.count);
      } else {
        const params: any = { page, limit: 20, status: statusFilter !== "ALL" ? statusFilter : undefined };
        if (search) params.search = search;
        if (dateFrom) params.dateFrom = dateFrom;
        if (dateTo) params.dateTo = dateTo;
        const res = await attendanceService.list(params);
        setRecords(res.data as AttendanceRecord[]);
        setTotalPages(res.pagination.totalPages);
        setTotal(res.pagination.total);
      }
    } catch {} finally { setLoading(false); }
  }, [tab, search, statusFilter, page, dateFrom, dateTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleSearchMember = useCallback(async (q: string) => {
    setCheckInSearch(q);
    if (q.length < 2) { setSearchResults([]); return; }
    try {
      const res = await attendanceService.searchMember(q);
      setSearchResults(res.data as SearchResult[]);
    } catch { setSearchResults([]); }
  }, []);

  const handleCheckIn = async () => {
    if (!selectedMember) return;
    setCheckingIn(true);
    try {
      await attendanceService.checkIn({ memberId: selectedMember.id, verificationMethod: checkInMethod, notes: checkInNotes || undefined });
      setCheckInOpen(false); setSelectedMember(null); setCheckInSearch(""); setCheckInNotes(""); setSearchResults([]);
      fetchData();
    } catch {} finally { setCheckingIn(false); }
  };

  const handleQuickCheckOut = async (memberId: string) => {
    setCheckingOut(true);
    try { await attendanceService.quickCheckOut(memberId); fetchData(); } catch {} finally { setCheckingOut(false); }
  };

  const handleCheckOut = async () => {
    if (!checkOutMember) return;
    setCheckingOut(true);
    try {
      await attendanceService.quickCheckOut(checkOutMember.id, checkOutNotes || undefined);
      setCheckOutOpen(false); setCheckOutMember(null); setCheckOutNotes("");
      fetchData();
    } catch {} finally { setCheckingOut(false); }
  };

  const openCheckIn = () => {
    setSelectedMember(null); setCheckInSearch(""); setCheckInMethod("MANUAL"); setCheckInNotes(""); setSearchResults([]);
    setCheckInOpen(true);
  };

  const openCheckOut = (member?: SearchResult) => {
    setCheckOutMember(member || null); setCheckOutNotes("");
    setCheckOutOpen(true);
  };

  const formatDuration = (minutes: number | null | undefined) => {
    if (!minutes && minutes !== 0) return "--";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Attendance</h1>
          <p className="text-muted-foreground">Track member check-ins and access control</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
            <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button onClick={openCheckIn}><LogIn className="mr-2 h-4 w-4" /> Check In</Button>
          <Button variant="outline" onClick={() => openCheckOut()}><LogOut className="mr-2 h-4 w-4" /> Check Out</Button>
        </div>
      </div>

      {/* Dashboard Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-gradient-to-br from-emerald-500/5 via-emerald-500/5 to-transparent">
          <CardContent className="flex items-center justify-between p-4">
            <div><p className="text-xs text-muted-foreground">Today's Check-ins</p><p className="text-3xl font-bold text-emerald-500">{todayData?.todayCheckIns ?? 0}</p></div>
            <div className="rounded-full bg-emerald-500/10 p-2.5"><LogIn className="h-5 w-5 text-emerald-500" /></div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-orange-500/5 via-orange-500/5 to-transparent">
          <CardContent className="flex items-center justify-between p-4">
            <div><p className="text-xs text-muted-foreground">Today's Check-outs</p><p className="text-3xl font-bold text-orange-500">{todayData?.todayCheckOuts ?? 0}</p></div>
            <div className="rounded-full bg-orange-500/10 p-2.5"><LogOut className="h-5 w-5 text-orange-500" /></div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-blue-500/5 via-blue-500/5 to-transparent">
          <CardContent className="flex items-center justify-between p-4">
            <div><p className="text-xs text-muted-foreground">Currently Inside</p><p className="text-3xl font-bold text-blue-500">{todayData?.currentlyInside ?? 0}</p></div>
            <div className="rounded-full bg-blue-500/10 p-2.5"><DoorOpen className="h-5 w-5 text-blue-500" /></div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-violet-500/5 via-violet-500/5 to-transparent">
          <CardContent className="flex items-center justify-between p-4">
            <div><p className="text-xs text-muted-foreground">Total Today</p><p className="text-3xl font-bold text-violet-500">{todayData?.totalToday ?? 0}</p></div>
            <div className="rounded-full bg-violet-500/10 p-2.5"><CalendarCheck className="h-5 w-5 text-violet-500" /></div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Card>
        <CardHeader className="pb-0">
          <div className="flex flex-wrap items-center gap-2">
            {(["today", "inside", "list"] as const).map((t) => (
              <button key={t} onClick={() => { setTab(t); setPage(1); }}
                className={cn("rounded-lg px-4 py-2 text-sm font-medium transition-colors",
                  tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}>
                {t === "today" ? "Today" : t === "inside" ? "Currently Inside" : "All Records"}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              {tab === "list" && (
                <>
                  <Input placeholder="Search..." className="h-8 w-40 text-xs" value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                  <Input type="date" className="h-8 w-32 text-xs" value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)} />
                  <Input type="date" className="h-8 w-32 text-xs" value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)} />
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Member</th>
                  <th className="px-4 py-3 font-medium">Check In</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Check Out</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Duration</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Method</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
                    <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
                  </td></tr>
                ) : tab === "today" && todayData ? (
                  todayData.records.length === 0 ? (
                    <tr><td colSpan={7} className="px-4 py-16 text-center">
                      <CalendarCheck className="mx-auto h-10 w-10 text-muted-foreground/40" />
                      <p className="mt-2 text-sm text-muted-foreground">No check-ins today</p>
                    </td></tr>
                  ) : (
                    (todayData.records as AttendanceRecord[]).map((r) => (
                      <AttendanceRow key={r.id} record={r} onCheckOut={handleQuickCheckOut} formatDuration={formatDuration} />
                    ))
                  )
                ) : records.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-16 text-center">
                    {tab === "inside" ? (
                      <><DoorOpen className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-2 text-sm text-muted-foreground">No members inside the gym</p></>
                    ) : (
                      <><CalendarCheck className="mx-auto h-10 w-10 text-muted-foreground/40" /><p className="mt-2 text-sm text-muted-foreground">No attendance records found</p></>
                    )}
                  </td></tr>
                ) : (
                  records.map((r) => (
                    <AttendanceRow key={r.id} record={r} onCheckOut={handleQuickCheckOut} formatDuration={formatDuration} />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>

        {tab !== "today" && totalPages > 1 && (
          <CardContent className="flex items-center justify-between border-t px-4 py-3">
            <p className="text-xs text-muted-foreground">Page {page} of {totalPages} ({total} records)</p>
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

      {/* Check-In Dialog */}
      <Dialog open={checkInOpen} onOpenChange={setCheckInOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><LogIn className="h-5 w-5 text-primary" /> Member Check-In</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Search Member</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Name, ID, phone, or barcode..." value={checkInSearch}
                  onChange={(e) => handleSearchMember(e.target.value)} />
              </div>
              {searchResults.length > 0 && (
                <div className="max-h-48 space-y-1 overflow-y-auto rounded-md border p-1">
                  {searchResults.map((m) => (
                    <button key={m.id} type="button"
                      onClick={() => { setSelectedMember(m); setSearchResults([]); setCheckInSearch(`${m.firstName} ${m.lastName}`); }}
                      className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-muted">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary/10 text-[10px] text-primary">{m.firstName[0]}{m.lastName[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium">{m.firstName} {m.lastName}</p>
                        <p className="text-[10px] text-muted-foreground">{m.memberId} · {m.phone}</p>
                      </div>
                      {m.isInside && <Badge variant="outline" className="text-[10px] border-blue-500 text-blue-500">Inside</Badge>}
                      {!m.activeMembership && <Badge variant="outline" className="text-[10px] border-red-500 text-red-500">No Plan</Badge>}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {selectedMember && (
              <>
                <Separator />
                <div className="rounded-md bg-muted/50 p-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">{selectedMember.firstName[0]}{selectedMember.lastName[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{selectedMember.firstName} {selectedMember.lastName}</p>
                      <p className="text-xs text-muted-foreground">{selectedMember.memberId} · {selectedMember.phone}</p>
                    </div>
                  </div>
                  <Separator className="my-2" />
                  <div className="space-y-1 text-xs">
                    {selectedMember.activeMembership ? (
                      <p className="flex items-center gap-1 text-emerald-500"><CheckCircle className="h-3 w-3" /> {selectedMember.activeMembership.planName} (until {new Date(selectedMember.activeMembership.endDate).toLocaleDateString()})</p>
                    ) : (
                      <p className="flex items-center gap-1 text-red-500"><XCircle className="h-3 w-3" /> No active membership</p>
                    )}
                    {selectedMember.isInside && <p className="flex items-center gap-1 text-blue-500"><DoorOpen className="h-3 w-3" /> Currently inside gym</p>}
                    <p className="text-muted-foreground">Total visits: {selectedMember.totalVisits}</p>
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label>Verification Method</Label>
                  <div className="flex flex-wrap gap-2">
                    {["MANUAL", "QR", "BARCODE", "FACE_ID", "CARD"].map((m) => (
                      <button key={m} type="button" onClick={() => setCheckInMethod(m)}
                        className={cn("flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                          checkInMethod === m ? "border-primary bg-primary/10 text-primary" : "border-input hover:bg-muted")}>
                        {m === "QR" && <QrCode className="h-3.5 w-3.5" />}
                        {m === "BARCODE" && <Barcode className="h-3.5 w-3.5" />}
                        {m === "FACE_ID" && <Camera className="h-3.5 w-3.5" />}
                        {m === "CARD" && <Fingerprint className="h-3.5 w-3.5" />}
                        {m === "MANUAL" && <User className="h-3.5 w-3.5" />}
                        {m.charAt(0) + m.slice(1).toLowerCase().replace("_", " ")}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Notes (optional)</Label>
                  <Input value={checkInNotes} onChange={(e) => setCheckInNotes(e.target.value)} placeholder="e.g. Guest pass, first visit" />
                </div>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckInOpen(false)}>Cancel</Button>
            <Button onClick={handleCheckIn} disabled={checkingIn || !selectedMember || selectedMember.isInside || !selectedMember.activeMembership}>
              {checkingIn ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Check-In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Check-Out Dialog */}
      <Dialog open={checkOutOpen} onOpenChange={setCheckOutOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><LogOut className="h-5 w-5 text-primary" /> Member Check-Out</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Search Member</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Name or ID..." value={checkOutMember ? `${checkOutMember.firstName} ${checkOutMember.lastName}` : ""}
                  onChange={(e) => {
                    const q = e.target.value;
                    if (q.length >= 2) {
                      attendanceService.searchMember(q).then((r) => {
                        const found = r.data.find((m: SearchResult) => m.isInside);
                        if (found) setCheckOutMember(found as SearchResult);
                      }).catch(() => {});
                    }
                  }} />
              </div>
            </div>
            {checkOutMember && (
              <div className="rounded-md bg-muted/50 p-3">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary">{checkOutMember.firstName[0]}{checkOutMember.lastName[0]}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium">{checkOutMember.firstName} {checkOutMember.lastName}</p>
                    <p className="text-xs text-muted-foreground">{checkOutMember.memberId}</p>
                  </div>
                </div>
              </div>
            )}
            <div className="grid gap-2">
              <Label>Notes (optional)</Label>
              <Input value={checkOutNotes} onChange={(e) => setCheckOutNotes(e.target.value)} placeholder="Check-out notes" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCheckOutOpen(false)}>Cancel</Button>
            <Button onClick={handleCheckOut} disabled={checkingOut || !checkOutMember}>
              {checkingOut ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Confirm Check-Out
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

function AttendanceRow({ record, onCheckOut, formatDuration }: {
  record: AttendanceRecord;
  onCheckOut: (memberId: string) => void;
  formatDuration: (m: number | null | undefined) => string;
}) {
  const navigate = useNavigate();
  const isInside = !record.checkOut;
  const checkInTime = new Date(record.checkIn);
  const checkOutTime = record.checkOut ? new Date(record.checkOut) : null;
  const duration = record.duration ?? (record.checkOut && record.checkIn
    ? Math.round((new Date(record.checkOut).getTime() - new Date(record.checkIn).getTime()) / 60000)
    : null);

  return (
    <tr className="border-b text-sm transition-colors hover:bg-muted/30">
      <td className="px-4 py-3">
        <button onClick={() => navigate(`/attendance/${record.id}`)} className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-[10px] text-primary">
              {record.member.firstName[0]}{record.member.lastName[0]}
            </AvatarFallback>
          </Avatar>
          <div className="text-left">
            <p className="font-medium text-sm">{record.member.firstName} {record.member.lastName}</p>
            <p className="text-[10px] text-muted-foreground">{record.member.memberId}</p>
          </div>
        </button>
      </td>
      <td className="px-4 py-3">
        <p className="text-xs font-medium">{checkInTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
        <p className="text-[10px] text-muted-foreground">{checkInTime.toLocaleDateString()}</p>
      </td>
      <td className="hidden px-4 py-3 md:table-cell">
        {checkOutTime ? (
          <><p className="text-xs">{checkOutTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p><p className="text-[10px] text-muted-foreground">{checkOutTime.toLocaleDateString()}</p></>
        ) : (
          <span className="text-xs text-blue-500">Active</span>
        )}
      </td>
      <td className="hidden px-4 py-3 sm:table-cell">
        <span className="text-xs">{formatDuration(duration)}</span>
      </td>
      <td className="hidden px-4 py-3 lg:table-cell">
        {record.verificationMethod && (
          <Badge variant="outline" className={cn("text-[10px]", verificationMethodColors[record.verificationMethod] || "bg-muted text-muted-foreground")}>
            {record.verificationMethod}
          </Badge>
        )}
      </td>
      <td className="px-4 py-3">
        {isInside ? (
          <Badge variant="outline" className="text-[10px] border-blue-500 text-blue-500 bg-blue-500/5"><DoorOpen className="mr-1 h-3 w-3" /> Inside</Badge>
        ) : (
          <Badge variant="outline" className="text-[10px] border-muted-foreground text-muted-foreground"><CheckCircle className="mr-1 h-3 w-3" /> Done</Badge>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => navigate(`/attendance/${record.id}`)}>
            <Search className="h-3.5 w-3.5" />
          </Button>
          {isInside && (
            <Button variant="ghost" size="icon" className="h-7 w-7 text-emerald-500 hover:text-emerald-500" onClick={() => onCheckOut(record.memberId)}>
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}

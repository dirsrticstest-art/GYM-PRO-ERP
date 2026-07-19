import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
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
import { attendanceService, AttendanceRecord } from "@/services/attendance";
import {
  Loader2, ArrowLeft, CalendarCheck, Clock, LogIn, LogOut, User, QrCode, Barcode, Camera, Fingerprint,
  Hash, FileText, RefreshCw, Trash2, Edit3, CheckCircle, DoorOpen,
} from "lucide-react";

const methodIcons: Record<string, any> = {
  QR: QrCode, BARCODE: Barcode, FACE_ID: Camera, MANUAL: User, CARD: Fingerprint,
};

export function AttendanceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [editNotes, setEditNotes] = useState("");
  const [editStaffNotes, setEditStaffNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchRecord = async () => {
    if (!id) return;
    try {
      const res = await attendanceService.getById(id);
      setRecord(res.data as AttendanceRecord);
    } catch {} finally { setLoading(false); }
  };

  useEffect(() => { fetchRecord(); }, [id]);

  const handleUpdate = async () => {
    if (!id) return;
    setSaving(true);
    try {
      await attendanceService.update(id, { notes: editNotes || undefined, staffNotes: editStaffNotes || undefined });
      setEditOpen(false);
      fetchRecord();
    } catch {} finally { setSaving(false); }
  };

  const handleDelete = async () => {
    if (!id || !window.confirm("Delete this attendance record?")) return;
    try { await attendanceService.delete(id); navigate("/attendance"); } catch {}
  };

  const handleCheckOut = async () => {
    if (!id) return;
    try { await attendanceService.checkOut(id); fetchRecord(); } catch {}
  };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  if (!record) return <div className="py-20 text-center text-muted-foreground">Attendance record not found</div>;

  const isInside = !record.checkOut;
  const checkInTime = new Date(record.checkIn);
  const checkOutTime = record.checkOut ? new Date(record.checkOut) : null;
  const duration = record.duration ?? (record.checkOut ? Math.round((checkOutTime!.getTime() - checkInTime.getTime()) / 60000) : null);
  const MethodIcon = methodIcons[record.verificationMethod || ""] || User;

  const formatDuration = (minutes: number | null) => {
    if (!minutes && minutes !== 0) return "--";
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/attendance")}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Attendance Record</h1>
              <Badge variant="outline" className={cn("text-xs", isInside ? "border-blue-500 text-blue-500" : "border-muted-foreground text-muted-foreground")}>
                {isInside ? <><DoorOpen className="mr-1 h-3 w-3" /> Inside</> : <><CheckCircle className="mr-1 h-3 w-3" /> Checked Out</>}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{record.member.firstName} {record.member.lastName} · {record.member.memberId}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={fetchRecord}><RefreshCw className="mr-2 h-4 w-4" /> Refresh</Button>
          {isInside && <Button size="sm" onClick={handleCheckOut}><LogOut className="mr-2 h-4 w-4" /> Check Out</Button>}
          <Button variant="outline" size="sm" onClick={() => { setEditNotes(record.notes || ""); setEditStaffNotes(record.staffNotes || ""); setEditOpen(true); }}>
            <Edit3 className="mr-2 h-4 w-4" /> Edit
          </Button>
          <Button variant="destructive" size="sm" onClick={handleDelete}><Trash2 className="mr-2 h-4 w-4" /> Delete</Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Member Card */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4 text-primary" /> Member</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback className="bg-primary/10 text-primary">{record.member.firstName[0]}{record.member.lastName[0]}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{record.member.firstName} {record.member.lastName}</p>
                <p className="text-xs text-muted-foreground">#{record.member.memberId}</p>
              </div>
            </div>
            <Separator />
            <div className="flex items-center gap-2 text-sm"><Hash className="h-4 w-4 text-muted-foreground" /> {record.member.memberId}</div>
            <div className="flex items-center gap-2 text-sm"><User className="h-4 w-4 text-muted-foreground" /> {record.member.phone}</div>
          </CardContent>
        </Card>

        {/* Timing Card */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Clock className="h-4 w-4 text-primary" /> Timing</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <LogIn className="h-4 w-4 text-emerald-500" />
              <div><span className="text-muted-foreground">Check In:</span> <strong>{checkInTime.toLocaleString()}</strong></div>
            </div>
            {checkOutTime ? (
              <div className="flex items-center gap-2 text-sm">
                <LogOut className="h-4 w-4 text-orange-500" />
                <div><span className="text-muted-foreground">Check Out:</span> <strong>{checkOutTime.toLocaleString()}</strong></div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm"><LogOut className="h-4 w-4 text-muted-foreground" /><span className="text-muted-foreground">Not yet checked out</span></div>
            )}
            <Separator />
            <div className="flex items-center gap-2 text-sm">
              <Clock className="h-4 w-4 text-violet-500" />
              <div><span className="text-muted-foreground">Duration:</span> <strong>{formatDuration(duration)}</strong></div>
            </div>
          </CardContent>
        </Card>

        {/* Verification Card */}
        <Card>
          <CardHeader className="pb-3"><CardTitle className="flex items-center gap-2 text-base"><Fingerprint className="h-4 w-4 text-primary" /> Verification</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <MethodIcon className="h-4 w-4 text-muted-foreground" />
              <div><span className="text-muted-foreground">Method:</span> <strong>{record.verificationMethod || "Manual"}</strong></div>
            </div>
            {record.notes && <div className="flex items-start gap-2 text-sm"><FileText className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><span className="text-muted-foreground">Notes:</span> {record.notes}</div></div>}
            {record.staffNotes && <div className="flex items-start gap-2 text-sm"><FileText className="mt-0.5 h-4 w-4 text-muted-foreground" /><div><span className="text-muted-foreground">Staff Notes:</span> {record.staffNotes}</div></div>}
          </CardContent>
        </Card>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Edit Attendance Notes</DialogTitle></DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2"><Label>Notes</Label><Textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} rows={2} /></div>
            <div className="grid gap-2"><Label>Staff Notes</Label><Textarea value={editStaffNotes} onChange={(e) => setEditStaffNotes(e.target.value)} rows={2} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

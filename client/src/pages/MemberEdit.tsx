import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { membersService } from "@/services/members";
import { cn } from "@/lib/utils";
import {
  User,
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
} from "lucide-react";

export function MemberEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    emergencyName: "",
    emergencyPhone: "",
    emergencyRelation: "",
    healthNotes: "",
    photoConsent: false,
    idType: "",
    idNumber: "",
    occupation: "",
    referralSource: "",
    height: "",
    weight: "",
    bodyFat: "",
    notes: "",
    status: "",
  });

  useEffect(() => {
    if (!id) return;
    membersService
      .getById(id)
      .then((res) => {
        const m = res.data;
        setForm({
          firstName: m.firstName,
          lastName: m.lastName,
          email: m.email || "",
          phone: m.phone,
          dateOfBirth: m.dateOfBirth ? m.dateOfBirth.split("T")[0] : "",
          gender: m.gender || "",
          address: m.address || "",
          city: m.city || "",
          state: m.state || "",
          zipCode: m.zipCode || "",
          emergencyName: m.emergencyName || "",
          emergencyPhone: m.emergencyPhone || "",
          emergencyRelation: m.emergencyRelation || "",
          healthNotes: m.healthNotes || "",
          photoConsent: m.photoConsent,
          idType: m.idType || "",
          idNumber: m.idNumber || "",
          occupation: m.occupation || "",
          referralSource: m.referralSource || "",
          height: m.height?.toString() || "",
          weight: m.weight?.toString() || "",
          bodyFat: m.bodyFat?.toString() || "",
          notes: m.notes || "",
          status: m.status,
        });
      })
      .catch(() => setError("Member not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const update = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async () => {
    if (!form.firstName || !form.lastName || !form.phone) return;
    setSaving(true);
    try {
      await membersService.update(id!, {
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email || null,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender || null,
        address: form.address || null,
        city: form.city || null,
        state: form.state || null,
        zipCode: form.zipCode || null,
        emergencyName: form.emergencyName || null,
        emergencyPhone: form.emergencyPhone || null,
        emergencyRelation: form.emergencyRelation || null,
        healthNotes: form.healthNotes || null,
        photoConsent: form.photoConsent,
        idType: form.idType || null,
        idNumber: form.idNumber || null,
        occupation: form.occupation || null,
        referralSource: form.referralSource || null,
        height: form.height ? parseFloat(form.height) : null,
        weight: form.weight ? parseFloat(form.weight) : null,
        bodyFat: form.bodyFat ? parseFloat(form.bodyFat) : null,
        notes: form.notes || null,
        status: form.status,
      });
      navigate(`/members/${id}`);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
          <p className="mt-2 text-lg font-medium">{error}</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/members")}>
            Back to Members
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/members/${id}`)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Edit Member</h1>
          <p className="text-muted-foreground">{form.firstName} {form.lastName}</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <User className="h-5 w-5 text-primary" />
            Personal Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4 mb-4">
            <span className="text-sm text-muted-foreground">Status:</span>
            {["ACTIVE", "INACTIVE", "SUSPENDED", "EXPIRED"].map((s) => (
              <button
                key={s}
                onClick={() => update("status", s)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                  form.status === s
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-muted/80",
                )}
              >
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>First Name *</Label>
              <Input value={form.firstName} onChange={(e) => update("firstName", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Last Name *</Label>
              <Input value={form.lastName} onChange={(e) => update("lastName", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Phone *</Label>
              <Input value={form.phone} onChange={(e) => update("phone", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Date of Birth</Label>
              <Input type="date" value={form.dateOfBirth} onChange={(e) => update("dateOfBirth", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Gender</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
                value={form.gender}
                onChange={(e) => update("gender", e.target.value)}
              >
                <option value="">Select</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <Separator />
          <p className="text-sm font-medium">Address</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label>Address</Label>
              <Input value={form.address} onChange={(e) => update("address", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input value={form.city} onChange={(e) => update("city", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>State</Label>
              <Input value={form.state} onChange={(e) => update("state", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>ZIP Code</Label>
              <Input value={form.zipCode} onChange={(e) => update("zipCode", e.target.value)} />
            </div>
          </div>

          <Separator />
          <p className="text-sm font-medium">Emergency Contact</p>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input value={form.emergencyName} onChange={(e) => update("emergencyName", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={form.emergencyPhone} onChange={(e) => update("emergencyPhone", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Relation</Label>
              <Input value={form.emergencyRelation} onChange={(e) => update("emergencyRelation", e.target.value)} />
            </div>
          </div>

          <Separator />
          <p className="text-sm font-medium">Medical & Body Stats</p>
          <div className="space-y-2">
            <Label>Health Notes</Label>
            <textarea
              className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.healthNotes}
              onChange={(e) => update("healthNotes", e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="photoConsent" className="h-4 w-4" checked={form.photoConsent} onChange={(e) => update("photoConsent", e.target.checked)} />
            <Label htmlFor="photoConsent">Photo consent granted</Label>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Height (cm)</Label>
              <Input type="number" step="0.1" value={form.height} onChange={(e) => update("height", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Weight (kg)</Label>
              <Input type="number" step="0.1" value={form.weight} onChange={(e) => update("weight", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Body Fat %</Label>
              <Input type="number" step="0.1" value={form.bodyFat} onChange={(e) => update("bodyFat", e.target.value)} />
            </div>
          </div>

          <Separator />
          <div className="space-y-2">
            <Label>Notes</Label>
            <textarea
              className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </div>

          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={() => navigate(`/members/${id}`)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

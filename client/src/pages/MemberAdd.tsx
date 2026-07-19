import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { membersService } from "@/services/members";
import { api } from "@/services/api";
import {
  UserPlus,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Save,
  Loader2,
} from "lucide-react";

interface PlanOption {
  id: string;
  name: string;
  durationDays: number;
  price: number;
}

const initialForm = {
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
  membershipPlanId: "",
};

export function MemberAddPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [plans, setPlans] = useState<PlanOption[]>([]);

  useEffect(() => {
    api.get("/dashboard/summary").catch(() => {});
    api.get("/memberships/plans").then((res) => {
      if (res.data?.success) setPlans(res.data.data);
    }).catch(() => {
      // Use hardcoded plan list as fallback
      setPlans([
        { id: "plan1", name: "Monthly Basic", durationDays: 30, price: 49.99 },
        { id: "plan2", name: "Monthly Premium", durationDays: 30, price: 79.99 },
        { id: "plan3", name: "Quarterly", durationDays: 90, price: 149.99 },
        { id: "plan4", name: "Yearly", durationDays: 365, price: 499.99 },
      ]);
    });
  }, []);

  const update = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async () => {
    if (!form.firstName || !form.lastName || !form.phone) return;
    setSaving(true);
    try {
      const res = await membersService.create({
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
        membershipPlanId: form.membershipPlanId || null,
      });
      navigate(`/members/${res.data.id}`);
    } catch {
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/members")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Add Member</h1>
          <p className="text-muted-foreground">Register a new gym member</p>
        </div>
      </div>

      <div className="mb-6 flex items-center gap-2">
        {["Personal Info", "Medical & Body", "Membership"].map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <button
              onClick={() => setStep(i + 1)}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors",
                step >= i + 1 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
              )}
            >
              {i + 1}
            </button>
            <span className={cn("text-sm", step >= i + 1 ? "text-foreground" : "text-muted-foreground")}>
              {label}
            </span>
            {i < 2 && <ChevronRight className="h-4 w-4 text-muted-foreground/40" />}
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <UserPlus className="h-5 w-5 text-primary" />
            {step === 1 && "Personal Information"}
            {step === 2 && "Medical & Body Stats"}
            {step === 3 && "Membership & Notes"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input id="firstName" value={form.firstName} onChange={(e) => update("firstName", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input id="lastName" value={form.lastName} onChange={(e) => update("lastName", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <Input id="phone" value={form.phone} onChange={(e) => update("phone", e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input id="dateOfBirth" type="date" value={form.dateOfBirth} onChange={(e) => update("dateOfBirth", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <select
                    id="gender"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    value={form.gender}
                    onChange={(e) => update("gender", e.target.value)}
                  >
                    <option value="">Select gender</option>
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
                  <Label htmlFor="address">Address</Label>
                  <Input id="address" value={form.address} onChange={(e) => update("address", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={form.city} onChange={(e) => update("city", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input id="state" value={form.state} onChange={(e) => update("state", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input id="zipCode" value={form.zipCode} onChange={(e) => update("zipCode", e.target.value)} />
                </div>
              </div>
              <Separator />
              <p className="text-sm font-medium">Identification</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="idType">ID Type</Label>
                  <select
                    id="idType"
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    value={form.idType}
                    onChange={(e) => update("idType", e.target.value)}
                  >
                    <option value="">Select type</option>
                    <option value="NATIONAL_ID">National ID</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="DRIVERS_LICENSE">Driver's License</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="idNumber">ID Number</Label>
                  <Input id="idNumber" value={form.idNumber} onChange={(e) => update("idNumber", e.target.value)} />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="occupation">Occupation</Label>
                  <Input id="occupation" value={form.occupation} onChange={(e) => update("occupation", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="referralSource">Referral Source</Label>
                  <Input id="referralSource" value={form.referralSource} onChange={(e) => update("referralSource", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm font-medium">Emergency Contact</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="emergencyName">Contact Name</Label>
                  <Input id="emergencyName" value={form.emergencyName} onChange={(e) => update("emergencyName", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyPhone">Contact Phone</Label>
                  <Input id="emergencyPhone" value={form.emergencyPhone} onChange={(e) => update("emergencyPhone", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergencyRelation">Relation</Label>
                  <Input id="emergencyRelation" value={form.emergencyRelation} onChange={(e) => update("emergencyRelation", e.target.value)} />
                </div>
              </div>
              <Separator />
              <p className="text-sm font-medium">Medical Information</p>
              <div className="space-y-2">
                <Label htmlFor="healthNotes">Health Notes / Medical Conditions</Label>
                <textarea
                  id="healthNotes"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={form.healthNotes}
                  onChange={(e) => update("healthNotes", e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="photoConsent"
                  className="h-4 w-4 rounded border-gray-300"
                  checked={form.photoConsent}
                  onChange={(e) => update("photoConsent", e.target.checked)}
                />
                <Label htmlFor="photoConsent" className="text-sm">Photo consent granted</Label>
              </div>
              <Separator />
              <p className="text-sm font-medium">Body Stats</p>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input id="height" type="number" step="0.1" value={form.height} onChange={(e) => update("height", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input id="weight" type="number" step="0.1" value={form.weight} onChange={(e) => update("weight", e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bodyFat">Body Fat %</Label>
                  <Input id="bodyFat" type="number" step="0.1" value={form.bodyFat} onChange={(e) => update("bodyFat", e.target.value)} />
                </div>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <p className="text-sm font-medium">Membership Plan</p>
              {plans.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div
                    className={cn(
                      "cursor-pointer rounded-lg border-2 p-4 transition-all hover:border-primary/50",
                      !form.membershipPlanId && "border-muted",
                      form.membershipPlanId && "border-primary bg-primary/5",
                    )}
                    onClick={() => update("membershipPlanId", "")}
                  >
                    <p className="text-sm font-medium">No Plan</p>
                    <p className="text-xs text-muted-foreground">Register without a membership</p>
                  </div>
                  {plans.map((plan) => (
                    <div
                      key={plan.id}
                      className={cn(
                        "cursor-pointer rounded-lg border-2 p-4 transition-all hover:border-primary/50",
                        form.membershipPlanId === plan.id && "border-primary bg-primary/5",
                      )}
                      onClick={() => update("membershipPlanId", plan.id)}
                    >
                      <p className="text-sm font-medium">{plan.name}</p>
                      <p className="text-xs text-muted-foreground">{plan.durationDays} days</p>
                      <p className="mt-1 text-lg font-bold text-primary">${plan.price.toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Loading plans...</p>
              )}
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <textarea
                  id="notes"
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={form.notes}
                  onChange={(e) => update("notes", e.target.value)}
                />
              </div>
            </>
          )}

          <div className="flex justify-between pt-4">
            <Button variant="outline" onClick={() => step > 1 ? setStep(step - 1) : navigate("/members")}>
              {step > 1 ? <><ChevronLeft className="mr-2 h-4 w-4" /> Previous</> : "Cancel"}
            </Button>
            {step < 3 ? (
              <Button onClick={() => setStep(step + 1)}>
                Next <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={saving || !form.firstName || !form.lastName || !form.phone}>
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Member
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}


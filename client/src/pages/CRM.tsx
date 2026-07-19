import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Users, UserPlus, Ticket, Target, TrendingUp, Star, ArrowRight } from "lucide-react";
import { crmService, CRMDashboard } from "@/services/crm";

export function CRMPage() {
  const navigate = useNavigate();
  const [dash, setDash] = useState<CRMDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const r = await crmService.getDashboard(); setDash(r.data); } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">CRM</h1><p className="text-muted-foreground">Customer Relationship Management</p></div>
        <Button onClick={() => navigate("/crm/analytics")}><TrendingUp className="h-4 w-4 mr-2" /> Analytics</Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : dash ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Members</CardTitle>
                <Users className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dash.activeMembers}<span className="text-sm text-muted-foreground">/{dash.totalMembers}</span></p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Leads</CardTitle>
                <UserPlus className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dash.totalLeads}<span className="text-sm text-muted-foreground"> {dash.newLeads} new</span></p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Open Tickets</CardTitle>
                <Ticket className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-amber-600">{dash.openTickets}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Campaigns</CardTitle>
                <Target className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">{dash.campaigns}</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><UserPlus className="h-5 w-5" /> Recent Leads</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {dash.recentLeads.length > 0 ? dash.recentLeads.slice(0, 6).map((l) => (
                  <div key={l.id} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/crm/leads`)}>
                    <div><p className="font-medium">{l.firstName} {l.lastName}</p><p className="text-xs text-muted-foreground">{l.source}</p></div>
                    <Badge variant={l.status === "CONVERTED" ? "default" : l.status === "NEW" ? "secondary" : "outline"}>{l.status}</Badge>
                  </div>
                )) : <p className="text-sm text-muted-foreground text-center py-4">No leads yet</p>}
                <Button variant="ghost" className="w-full" onClick={() => navigate("/crm/leads")}>View All <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Ticket className="h-5 w-5" /> Recent Tickets</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {dash.recentTickets.length > 0 ? dash.recentTickets.slice(0, 6).map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-muted/50 cursor-pointer" onClick={() => navigate(`/crm/tickets`)}>
                    <div><p className="font-medium truncate max-w-[200px]">{t.subject}</p><p className="text-xs text-muted-foreground">{t.member?.firstName} {t.member?.lastName}</p></div>
                    <Badge variant={t.priority === "URGENT" ? "destructive" : t.priority === "HIGH" ? "default" : "secondary"}>{t.priority}</Badge>
                  </div>
                )) : <p className="text-sm text-muted-foreground text-center py-4">No tickets</p>}
                <Button variant="ghost" className="w-full" onClick={() => navigate("/crm/tickets")}>View All <ArrowRight className="h-4 w-4 ml-2" /></Button>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><Star className="h-5 w-5" /> Top Members</CardTitle></CardHeader>
            <CardContent>
              <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-muted-foreground"><th className="text-left py-2 px-2">Name</th><th className="text-right py-2 px-2">Visits</th><th className="text-right py-2 px-2">Total Spent</th><th className="text-right py-2 px-2">Status</th></tr></thead>
                <tbody>{dash.topMembers.map((m) => (<tr key={m.id} className="border-b hover:bg-muted/50"><td className="py-2 px-2 font-medium">{m.firstName} {m.lastName}</td><td className="py-2 px-2 text-right">{m.totalVisits}</td><td className="py-2 px-2 text-right">${(m.totalSpent || 0).toFixed(2)}</td><td className="py-2 px-2 text-right"><Badge variant={m.status === "ACTIVE" ? "default" : "secondary"}>{m.status}</Badge></td></tr>))}</tbody></table></div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => navigate("/crm/leads")}><UserPlus className="h-4 w-4 mr-2" /> Leads</Button>
            <Button variant="outline" onClick={() => navigate("/crm/follow-ups")}><Target className="h-4 w-4 mr-2" /> Follow-ups</Button>
            <Button variant="outline" onClick={() => navigate("/crm/tickets")}><Ticket className="h-4 w-4 mr-2" /> Tickets</Button>
            <Button variant="outline" onClick={() => navigate("/crm/campaigns")}><TrendingUp className="h-4 w-4 mr-2" /> Campaigns</Button>
          </div>
        </>
      ) : null}
    </motion.div>
  );
}

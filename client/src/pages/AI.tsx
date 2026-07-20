import { useState, useCallback, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, Brain, TrendingUp, Users, Clock, Package, AlertTriangle, Lightbulb, Target, Zap, RefreshCw } from "lucide-react";
import { aiService, AIDashboard, SmartRecommendations, InventoryForecast, ChurnAnalysis } from "@/services/ai";

export function AIPage() {
  const [dash, setDash] = useState<AIDashboard | null>(null);
  const [recs, setRecs] = useState<SmartRecommendations | null>(null);
  const [forecast, setForecast] = useState<InventoryForecast[]>([]);
  const [churn, setChurn] = useState<ChurnAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const [d, r, f, c] = await Promise.all([
        aiService.getDashboard(),
        aiService.getRecommendations(),
        aiService.getInventoryForecast(),
        aiService.getChurnAnalysis(),
      ]);
      setDash(d.data);
      setRecs(r.data);
      setForecast(f.data);
      setChurn(c.data);
    } catch {} finally { setLoading(false); }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  if (loading) return <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">AI Dashboard</h1><p className="text-muted-foreground">Smart analytics & automation insights</p></div>
        <Button variant="outline" onClick={fetch}><RefreshCw className="h-4 w-4 mr-2" /> Refresh</Button>
      </div>

      {dash && (
        <>
          <Card className={`border-2 ${dash.healthScore >= 70 ? "border-green-500" : dash.healthScore >= 40 ? "border-amber-500" : "border-red-500"}`}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Brain className="h-8 w-8 text-primary" />
                  <div><p className="text-lg font-semibold">Business Health Score</p><p className="text-sm text-muted-foreground">Composite score from revenue, retention, inventory & attendance</p></div>
                </div>
                <div className="text-right">
                  <p className={`text-4xl font-bold ${dash.healthScore >= 70 ? "text-green-500" : dash.healthScore >= 40 ? "text-amber-500" : "text-red-500"}`}>{dash.healthScore}/100</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Period Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">${dash.period.month.toFixed(2)}</p>
                <p className={`text-xs ${dash.period.growth >= 0 ? "text-green-600" : "text-red-600"}`}>{dash.period.growth >= 0 ? "+" : ""}{dash.period.growth}% vs last month</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Member Retention</CardTitle>
                <Users className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{dash.members.retentionRate}%</p>
                <p className="text-xs text-muted-foreground">{dash.members.active}/{dash.members.total} active</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Attendance</CardTitle>
                <Clock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{dash.attendance.monthTotal}</p>
                <p className="text-xs text-muted-foreground">Peak: {dash.attendance.peakHours.map((p) => `${p.hour}:00`).join(", ")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Low Stock</CardTitle>
                <Package className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold text-red-600">{dash.inventory.lowStock}</p>
                <p className="text-xs text-muted-foreground">of {dash.inventory.totalProducts} products</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Lightbulb className="h-5 w-5 text-amber-500" /> AI Recommendations</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                {dash.recommendations.slice(0, 5).map((r, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 rounded-lg border">
                    <Badge variant={r.priority === "high" ? "destructive" : r.priority === "medium" ? "default" : "secondary"} className="mt-0.5 text-xs">{r.priority}</Badge>
                    <div><p className="text-sm font-medium capitalize">{r.type}</p><p className="text-xs text-muted-foreground">{r.message}</p></div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-green-500" /> Revenue Forecast (7 days)</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dash.revenueForecast.slice(0, 7).map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{f.date}</span>
                      <div className="flex items-center gap-2 flex-1 ml-3">
                        <div className="h-2 rounded bg-primary" style={{ width: `${Math.min(100, (f.predicted / Math.max(...dash.revenueForecast.map((x) => x.predicted))) * 100)}%`, maxWidth: "200px" }} />
                      </div>
                      <span className="font-medium w-20 text-right">${f.predicted.toFixed(0)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Target className="h-5 w-5 text-red-500" /> Churn Risk Analysis</CardTitle></CardHeader>
              <CardContent>
                {churn.filter((c) => c.churnRisk === "high").slice(0, 5).length > 0 ? (
                  <div className="space-y-2">
                    {churn.filter((c) => c.churnRisk === "high").slice(0, 5).map((c) => (
                      <div key={c.memberId} className="flex items-center justify-between text-sm p-2 rounded-lg border border-red-200">
                        <div><p className="font-medium">{c.firstName} {c.lastName}</p><p className="text-xs text-muted-foreground">{c.suggestedAction}</p></div>
                        <Badge variant="destructive">{c.churnScore}%</Badge>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">No high-risk members</p>}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Package className="h-5 w-5 text-orange-500" /> Inventory Forecast</CardTitle></CardHeader>
              <CardContent>
                {forecast.filter((f) => f.needsReorder).slice(0, 5).length > 0 ? (
                  <div className="space-y-2">
                    {forecast.filter((f) => f.needsReorder).slice(0, 5).map((f) => (
                      <div key={f.productId} className="flex items-center justify-between text-sm p-2 rounded-lg border border-amber-200">
                        <div><p className="font-medium">{f.name}</p><p className="text-xs text-muted-foreground">Stock: {f.currentStock} · Selling {f.dailyRate}/day</p></div>
                        <div className="text-right"><p className="font-medium text-amber-600">{f.daysUntilOutOfStock} days</p><p className="text-xs text-muted-foreground">Order {f.suggestedReorderQty}</p></div>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted-foreground text-center py-4">All products well-stocked</p>}
              </CardContent>
            </Card>
          </div>

          {recs && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-primary" /> Smart Recommendations</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                {recs.recommendations.map((r, i) => (
                  <div key={i} className="p-4 rounded-lg border">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2"><Badge variant={r.priority === "high" ? "destructive" : "secondary"}>{r.priority}</Badge><span className="font-semibold capitalize">{r.type}</span></div>
                      <span className="text-xs text-muted-foreground">{r.impact}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{r.description}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </motion.div>
  );
}

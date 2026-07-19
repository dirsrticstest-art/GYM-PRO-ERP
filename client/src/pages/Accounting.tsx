import { useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, DollarSign, TrendingUp, TrendingDown, PiggyBank, Landmark, Wallet, BarChart3, ArrowRight } from "lucide-react";
import { accountingService, AccountingDashboard } from "@/services/accounting";

export function AccountingPage() {
  const navigate = useNavigate();
  const [dash, setDash] = useState<AccountingDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("month");

  const fetch = useCallback(async () => {
    setLoading(true);
    try { const r = await accountingService.getDashboard({ period }); setDash(r.data); } catch {} finally { setLoading(false); }
  }, [period]);

  useEffect(() => { fetch(); }, [fetch]);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold tracking-tight">Accounting</h1><p className="text-muted-foreground">Financial management dashboard</p></div>
        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="today">Today</SelectItem>
            <SelectItem value="week">This Week</SelectItem>
            <SelectItem value="month">This Month</SelectItem>
            <SelectItem value="quarter">This Quarter</SelectItem>
            <SelectItem value="year">This Year</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex justify-center py-12"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
      ) : dash ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Period Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-green-600">${dash.periodSales.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Period Income</CardTitle>
                <TrendingUp className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold">${dash.periodIncome.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Period Expenses</CardTitle>
                <TrendingDown className="h-4 w-4 text-red-600" />
              </CardHeader>
              <CardContent><p className="text-2xl font-bold text-red-600">${dash.periodExpense.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Net Profit</CardTitle>
                <PiggyBank className={`h-4 w-4 ${dash.netProfit >= 0 ? "text-green-600" : "text-red-600"}`} />
              </CardHeader>
              <CardContent><p className={`text-2xl font-bold ${dash.netProfit >= 0 ? "text-green-600" : "text-red-600"}`}>${dash.netProfit.toFixed(2)}</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Cash Balance</CardTitle>
                <Wallet className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent><p className="text-xl font-bold">${dash.cashBalance.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Bank Balance</CardTitle>
                <Landmark className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent><p className="text-xl font-bold">${dash.bankBalance.toFixed(2)}</p></CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Today Sales</CardTitle>
                <BarChart3 className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent><p className="text-xl font-bold">${dash.todayRevenue.toFixed(2)}</p></CardContent>
            </Card>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle>Revenue Breakdown</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                  <div><p className="font-medium">Store Sales</p><p className="text-xs text-muted-foreground">Total all-time</p></div>
                  <p className="text-lg font-bold">${dash.storeRevenue.toFixed(2)}</p>
                </div>
                <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                  <div><p className="font-medium">Memberships</p><p className="text-xs text-muted-foreground">Total all-time</p></div>
                  <p className="text-lg font-bold">${dash.membershipRevenue.toFixed(2)}</p>
                </div>
                <div className="flex justify-between items-center p-3 rounded-lg bg-muted/50">
                  <div><p className="font-medium">Total Income</p><p className="text-xs text-muted-foreground">All sources</p></div>
                  <p className="text-lg font-bold">${dash.totalIncome.toFixed(2)}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>Expense Breakdown</CardTitle></CardHeader>
              <CardContent>
                {dash.expenseByCategory.length > 0 ? dash.expenseByCategory.slice(0, 6).map((e) => (
                  <div key={e.category} className="flex justify-between text-sm py-2 border-b last:border-0">
                    <span>{e.category}</span>
                    <span className="font-medium text-red-600">${e.amount.toFixed(2)}</span>
                  </div>
                )) : <p className="text-sm text-muted-foreground text-center py-4">No expenses recorded</p>}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={() => navigate("/accounting/income")}><TrendingUp className="h-4 w-4 mr-2" /> Income</Button>
              <Button variant="outline" onClick={() => navigate("/accounting/expenses")}><TrendingDown className="h-4 w-4 mr-2" /> Expenses</Button>
              <Button variant="outline" onClick={() => navigate("/accounting/payroll")}><DollarSign className="h-4 w-4 mr-2" /> Payroll</Button>
              <Button variant="outline" onClick={() => navigate("/accounting/cash")}><Wallet className="h-4 w-4 mr-2" /> Cash</Button>
              <Button variant="outline" onClick={() => navigate("/accounting/banks")}><Landmark className="h-4 w-4 mr-2" /> Banks</Button>
            </CardContent>
          </Card>
        </>
      ) : null}
    </motion.div>
  );
}

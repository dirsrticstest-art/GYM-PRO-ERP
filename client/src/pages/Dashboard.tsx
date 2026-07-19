import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { RevenueChart } from "@/components/charts/RevenueChart";
import { AttendanceChart } from "@/components/charts/AttendanceChart";
import { dashboardService } from "@/services/dashboard";
import type { DashboardSummary, ActivityItem, TopProduct, UpcomingRenewal, InventoryAlert } from "@/services/dashboard";
import {
  Users,
  DollarSign,
  CalendarCheck,
  Package,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  ShoppingCart,
  AlertTriangle,
  Clock,
  RefreshCw,
  Loader2,
  ChevronRight,
} from "lucide-react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

function timeAgo(timestamp: string): string {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const activityIcons: Record<string, string> = {
  member_joined: "text-emerald-500 bg-emerald-500/10",
  sale: "text-blue-500 bg-blue-500/10",
  check_in: "text-amber-500 bg-amber-500/10",
};

const activityInitials: Record<string, string> = {
  member_joined: "MJ",
  sale: "S",
  check_in: "CI",
};

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [renewals, setRenewals] = useState<UpcomingRenewal[]>([]);
  const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      dashboardService.getSummary(),
      dashboardService.getRecentActivities(),
      dashboardService.getTopProducts(),
      dashboardService.getUpcomingRenewals(),
      dashboardService.getInventoryAlerts(),
    ])
      .then(([s, a, p, r, i]) => {
        setSummary(s.data);
        setActivities(a.data);
        setTopProducts(p.data);
        setRenewals(r.data);
        setAlerts(i.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const statsCards = summary
    ? [
        {
          title: "Active Members",
          value: summary.members.active.toLocaleString(),
          change: `+${summary.members.newToday} today`,
          trend: summary.members.newToday > 0 ? "up" : "neutral",
          icon: Users,
          color: "text-blue-500",
          bg: "bg-blue-500/10",
          link: "/members",
        },
        {
          title: "Revenue (MTD)",
          value: `$${summary.revenue.thisMonth.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
          change: `Net $${summary.revenue.netProfit.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`,
          trend: summary.revenue.netProfit > 0 ? "up" : "down",
          icon: DollarSign,
          color: "text-emerald-500",
          bg: "bg-emerald-500/10",
          link: "/sales",
        },
        {
          title: "Check-ins Today",
          value: summary.attendance.today.toLocaleString(),
          change: `${summary.attendance.total.toLocaleString()} total`,
          trend: "neutral",
          icon: CalendarCheck,
          color: "text-amber-500",
          bg: "bg-amber-500/10",
          link: "/attendance",
        },
        {
          title: "Products",
          value: summary.products.total.toLocaleString(),
          change: `${summary.products.lowStock} low in stock`,
          trend: summary.products.lowStock > 3 ? "down" : "up",
          icon: Package,
          color: "text-purple-500",
          bg: "bg-purple-500/10",
          link: "/products",
        },
      ]
    : [];

  if (loading && !summary) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
          <p className="mt-3 text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      <motion.div variants={itemVariants} className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            Welcome back. Here's your gym at a glance.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData} disabled={loading}>
          <RefreshCw className={cn("mr-2 h-4 w-4", loading && "animate-spin")} />
          Refresh
        </Button>
      </motion.div>

      <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((stat) => (
          <Link key={stat.title} to={stat.link}>
            <Card className="transition-all hover:shadow-md hover:border-primary/20">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className={cn("rounded-lg p-2.5", stat.bg)}>
                    <stat.icon className={cn("h-5 w-5", stat.color)} />
                  </div>
                  <Badge
                    variant={
                      stat.trend === "up"
                        ? "success"
                        : stat.trend === "down"
                          ? "destructive"
                          : "secondary"
                    }
                    className="gap-1"
                  >
                    {stat.trend === "up" && <ArrowUpRight className="h-3 w-3" />}
                    {stat.trend === "down" && <ArrowDownRight className="h-3 w-3" />}
                    {stat.change}
                  </Badge>
                </div>
                <div className="mt-4">
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </motion.div>

      <div className="grid gap-6 lg:grid-cols-7">
        <motion.div variants={itemVariants} className="col-span-full lg:col-span-4">
          <RevenueChart />
        </motion.div>

        <motion.div variants={itemVariants} className="col-span-full lg:col-span-3">
          <AttendanceChart />
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Clock className="h-5 w-5 text-primary" />
                  Recent Activity
                </CardTitle>
                <Link
                  to="/reports"
                  className="text-xs text-muted-foreground hover:text-primary"
                >
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                {activities.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No recent activity
                  </p>
                )}
                {activities.map((activity, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/50"
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                        activityIcons[activity.type] || "bg-muted text-muted-foreground",
                      )}
                    >
                      {activityInitials[activity.type] || "A"}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm leading-tight">
                        {activity.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {timeAgo(activity.timestamp)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <ShoppingCart className="h-5 w-5 text-primary" />
                  Top Products
                </CardTitle>
                <Link
                  to="/products"
                  className="text-xs text-muted-foreground hover:text-primary"
                >
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {topProducts.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No sales data yet
                  </p>
                )}
                {topProducts.map((product, i) => (
                  <div
                    key={product.productId}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold",
                          i === 0
                            ? "bg-amber-500/10 text-amber-500"
                            : i === 1
                              ? "bg-slate-400/10 text-slate-400"
                              : i === 2
                                ? "bg-orange-500/10 text-orange-500"
                                : "bg-muted text-muted-foreground",
                        )}
                      >
                        {i + 1}
                      </div>
                      <div>
                        <p className="max-w-[140px] truncate text-sm font-medium">
                          {product.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {product.sold} sold
                        </p>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-emerald-500">
                      ${product.revenue.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants} className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Inventory Alerts
                </CardTitle>
                <Link
                  to="/products"
                  className="text-xs text-muted-foreground hover:text-primary"
                >
                  Manage
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {alerts.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    All products are well stocked
                  </p>
                )}
                {alerts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{item.sku}</p>
                    </div>
                    <div className="text-right">
                      <Badge variant="destructive" className="text-[10px]">
                        {item.stock} left
                      </Badge>
                      <p className="mt-0.5 text-[10px] text-muted-foreground">
                        Min: {item.minStock}
                      </p>
                    </div>
                  </div>
                ))}
                <Link
                  to="/products"
                  className="mt-3 flex items-center justify-center gap-1 text-xs text-muted-foreground hover:text-primary"
                >
                  View all products
                  <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="h-5 w-5 text-primary" />
                  Upcoming Renewals
                </CardTitle>
                <Link
                  to="/memberships"
                  className="text-xs text-muted-foreground hover:text-primary"
                >
                  View all
                </Link>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {renewals.length === 0 && (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No renewals due in the next 30 days
                  </p>
                )}
                {renewals.map((renewal) => (
                  <div
                    key={renewal.id}
                    className="flex items-center justify-between rounded-lg border p-3 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-primary/10 text-xs text-primary">
                          {renewal.memberName
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{renewal.memberName}</p>
                        <p className="text-xs text-muted-foreground">{renewal.plan}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">
                        ${renewal.amount.toFixed(2)}
                      </p>
                      <Badge
                        variant={
                          renewal.daysLeft <= 5
                            ? "destructive"
                            : renewal.daysLeft <= 14
                              ? "warning"
                              : "secondary"
                        }
                        className="text-[10px]"
                      >
                        {renewal.daysLeft === 0
                          ? "Today"
                          : `${renewal.daysLeft} days`}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Quick Stats
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {summary && (
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1 rounded-lg border p-4">
                    <p className="text-xs text-muted-foreground">New Members (MTD)</p>
                    <p className="text-2xl font-bold text-blue-500">
                      {summary.members.newThisMonth}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-emerald-500">
                      <TrendingUp className="h-3 w-3" />
                      {summary.members.active} active
                    </div>
                  </div>
                  <div className="space-y-1 rounded-lg border p-4">
                    <p className="text-xs text-muted-foreground">Sales (MTD)</p>
                    <p className="text-2xl font-bold text-emerald-500">
                      {summary.sales.thisMonth}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <ShoppingCart className="h-3 w-3" />
                      {summary.sales.today} today
                    </div>
                  </div>
                  <div className="space-y-1 rounded-lg border p-4">
                    <p className="text-xs text-muted-foreground">Total Revenue</p>
                    <p className="text-2xl font-bold text-primary">
                      ${summary.revenue.total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-emerald-500">
                      <ArrowUpRight className="h-3 w-3" />
                      Lifetime
                    </div>
                  </div>
                  <div className="space-y-1 rounded-lg border p-4">
                    <p className="text-xs text-muted-foreground">Total Members</p>
                    <p className="text-2xl font-bold text-amber-500">
                      {summary.members.total}
                    </p>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      {summary.members.byStatus
                        .filter((s) => s.status !== "ACTIVE")
                        .map((s) => `${s.status}: ${s.count}`)
                        .join(" | ") || "All active"}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}

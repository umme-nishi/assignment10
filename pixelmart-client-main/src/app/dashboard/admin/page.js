"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import {
  Users,
  Package,
  Clock,
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Store,
  Star,
  Tag,
  CreditCard,
  ShieldCheck,
  RefreshCw,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  UserPlus,
  BarChart3,
  Layers,
  Inbox,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

const CATEGORY_COLORS = ["#6366f1", "#8b5cf6", "#10b981", "#f59e0b", "#06b6d4", "#ec4899"];

function formatMonthLabel(raw) {
  if (!raw || !raw.includes("-")) return raw || "";
  const [y, m] = raw.split("-").map(Number);
  if (!y || !m) return raw;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
}

function getInitials(name) {
  return String(name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

function UserAvatar({ src, name }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name || "User"}
        onError={() => setBroken(true)}
        className="h-9 w-9 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
      />
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
      {getInitials(name)}
    </div>
  );
}

function ChartTooltip({ active, payload, label, currencyKeys = [] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
      {label && <p className="mb-1 font-bold text-slate-700 dark:text-slate-200">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="flex items-center justify-between gap-4 font-semibold" style={{ color: entry.color || "#6366f1" }}>
          <span className="capitalize text-slate-500 dark:text-slate-400">{entry.name}:</span>
          <span className="tabular-nums text-slate-900 dark:text-white">
            {currencyKeys.includes(entry.dataKey) ? formatTk(entry.value) : entry.value}
          </span>
        </p>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [chartMetric, setChartMetric] = useState("revenue"); // revenue | orders
  const [lastUpdated, setLastUpdated] = useState(null);

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const r = await apiFetch("/api/analytics/admin", { cache: "no-store" });
      setStats(r.data || null);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      const msg = err.message || "Failed to load dashboard analytics.";
      setError(msg);
      if (!silent) toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load(true);
  }, []);

  const pendingProducts = stats?.pendingApprovals ?? 0;
  const pendingSellers = stats?.pendingSellerApps ?? 0;
  const pendingBadges = stats?.pendingVerifications ?? 0;
  const totalPending = pendingProducts + pendingSellers + pendingBadges;

  const monthlyData = (stats?.monthlyRevenue || []).map((m) => ({
    ...m,
    label: formatMonthLabel(m.month),
  }));

  const registrationData = (stats?.userRegistrations || []).map((u) => ({
    ...u,
    label: formatMonthLabel(u.month),
  }));

  const categoryData = stats?.categoryChart || [];
  const totalCategoryProducts = categoryData.reduce((sum, c) => sum + (c.value || 0), 0);

  return (
    <DashboardShell role="admin" title="Admin Analytics Overview">
      {/* Top Bar */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Real-time marketplace metrics powered by MongoDB Aggregation.
          </p>
          {lastUpdated && (
            <p className="mt-0.5 text-[11px] text-slate-400">
              Last synced {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => load(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh Data
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => load(false)}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/60" />
            ))}
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-72 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/60" />
            <div className="h-72 animate-pulse rounded-2xl bg-slate-200/80 dark:bg-slate-800/60" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Action Needed Alert Banner */}
          {totalPending > 0 ? (
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/70 dark:bg-amber-950/30 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    {totalPending} item{totalPending > 1 ? "s" : ""} waiting for your review
                  </p>
                  <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
                    {pendingProducts} product{pendingProducts !== 1 ? "s" : ""} • {pendingSellers} store app{pendingSellers !== 1 ? "s" : ""} • {pendingBadges} badge request{pendingBadges !== 1 ? "s" : ""}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pendingProducts > 0 && (
                  <Link
                    href="/dashboard/admin/products"
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-amber-700"
                  >
                    Review Products <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {pendingSellers + pendingBadges > 0 && (
                  <Link
                    href="/dashboard/admin/sellers"
                    className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
                  >
                    Review Sellers <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-900/70 dark:bg-emerald-950/30 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              All caught up — no pending product or seller requests right now.
            </div>
          )}

          {/* Primary KPI Cards (Clickable) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Link
              href="/dashboard/admin/users"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Users</span>
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {stats?.totalUsers ?? 0}
              </p>
              <p className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {stats?.totalSellers ?? 0} Sellers • {stats?.totalBuyers ?? 0} Buyers
                </span>
                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
              </p>
            </Link>

            <Link
              href="/dashboard/admin/products"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-violet-700"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Products</span>
                <div className="rounded-xl bg-violet-50 p-2 text-violet-600 dark:bg-violet-950 dark:text-violet-400">
                  <Package className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {stats?.totalProducts ?? 0}
              </p>
              <p className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {stats?.approvedProducts ?? 0} live • {stats?.rejectedProducts ?? 0} rejected
                </span>
                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
              </p>
            </Link>

            <Link
              href="/dashboard/admin/products"
              className={`group rounded-2xl border bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:bg-slate-900 ${
                totalPending > 0
                  ? "border-amber-300 dark:border-amber-800"
                  : "border-slate-200 dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Approvals</span>
                <div className="rounded-xl bg-amber-50 p-2 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-amber-600 dark:text-amber-400">
                {pendingProducts}
              </p>
              <p className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>{pendingSellers + pendingBadges} seller/badge pending</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
              </p>
            </Link>

            <Link
              href="/dashboard/admin/payments"
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Verified Gross Revenue</span>
                <div className="rounded-xl bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
                  <DollarSign className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-3 text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatTk(stats?.grossRevenue ?? 0)}
              </p>
              <p className="mt-1 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Platform fee: {formatTk(stats?.platformCommission ?? 0)}</span>
                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:opacity-100" />
              </p>
            </Link>
          </div>

          {/* Secondary Compact KPIs */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Link
              href="/dashboard/admin/orders"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Paid Orders</p>
                <p className="text-xl font-extrabold tabular-nums">{stats?.totalOrders ?? 0}</p>
                {(stats?.pendingOrders || 0) > 0 && (
                  <p className="text-[11px] text-amber-600 dark:text-amber-400">{stats.pendingOrders} pending</p>
                )}
              </div>
              <ShoppingBag className="h-5 w-5 text-indigo-500" />
            </Link>

            <Link
              href="/dashboard/admin/sellers"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Seller Requests</p>
                <p className="text-xl font-extrabold tabular-nums">{pendingSellers}</p>
                <p className="text-[11px] text-slate-400">{pendingBadges} badge requests</p>
              </div>
              <Store className="h-5 w-5 text-violet-500" />
            </Link>

            <Link
              href="/dashboard/admin/reviews"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Total Reviews</p>
                <p className="text-xl font-extrabold tabular-nums">{stats?.totalReviews ?? 0}</p>
                <p className="text-[11px] text-slate-400">Moderation queue</p>
              </div>
              <Star className="h-5 w-5 text-amber-500" />
            </Link>

            <Link
              href="/dashboard/admin/payments"
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3.5 transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
            >
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Assets Sold</p>
                <p className="text-xl font-extrabold tabular-nums">{stats?.totalItemsSold ?? 0}</p>
                <p className="text-[11px] text-emerald-600 dark:text-emerald-400">Verified orders</p>
              </div>
              <TrendingUp className="h-5 w-5 text-emerald-500" />
            </Link>
          </div>

          {/* Charts Row 1: Monthly Sales / Revenue + User Registration Statistics */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-emerald-500" />
                  <h2 className="text-base font-bold">
                    {chartMetric === "revenue" ? "Monthly Revenue (৳)" : "Monthly Paid Orders"}
                  </h2>
                </div>
                <div className="inline-flex rounded-xl bg-slate-100 p-0.5 text-xs dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setChartMetric("revenue")}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      chartMetric === "revenue"
                        ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Revenue
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric("orders")}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      chartMetric === "orders"
                        ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Orders
                  </button>
                </div>
              </div>

              {monthlyData.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 dark:border-slate-800">
                  <Inbox className="mb-2 h-6 w-6" />
                  No verified paid orders recorded yet.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyData}>
                      <defs>
                        <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartMetric === "revenue" ? "#10b981" : "#6366f1"} stopOpacity={0.3} />
                          <stop offset="95%" stopColor={chartMetric === "revenue" ? "#10b981" : "#6366f1"} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                      <Tooltip content={<ChartTooltip currencyKeys={["revenue"]} />} />
                      <Area
                        type="monotone"
                        dataKey={chartMetric}
                        name={chartMetric === "revenue" ? "Revenue" : "Orders"}
                        stroke={chartMetric === "revenue" ? "#10b981" : "#6366f1"}
                        strokeWidth={2.5}
                        fill="url(#revGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-indigo-500" />
                <h2 className="text-base font-bold">User Registration Statistics</h2>
              </div>

              {registrationData.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 dark:border-slate-800">
                  <Inbox className="mb-2 h-6 w-6" />
                  No user signup history available yet.
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={registrationData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#64748b" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                      <Tooltip content={<ChartTooltip />} />
                      <Bar dataKey="users" name="New Users" fill="#6366f1" radius={[8, 8, 0, 0]} maxBarSize={48} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Charts Row 2: Product Category Distribution + Quick Actions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
              <div className="mb-4 flex items-center gap-2">
                <Layers className="h-5 w-5 text-violet-500" />
                <h2 className="text-base font-bold">Product Category Distribution</h2>
              </div>

              {categoryData.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-400 dark:border-slate-800">
                  <Inbox className="mb-2 h-6 w-6" />
                  No products found in any category yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-2">
                  <div className="h-60 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={88}
                          paddingAngle={3}
                        >
                          {categoryData.map((entry, idx) => (
                            <Cell key={entry.name} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-3">
                    {categoryData.map((c, idx) => {
                      const pct = totalCategoryProducts
                        ? Math.round((c.value / totalCategoryProducts) * 100)
                        : 0;
                      const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                      return (
                        <div key={c.name}>
                          <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                              {c.name}
                            </span>
                            <span className="tabular-nums text-slate-500 dark:text-slate-400">
                              {c.value} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{ width: `${pct}%`, backgroundColor: color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="mb-4 text-base font-bold">Quick Actions</h2>
              <div className="grid grid-cols-1 gap-2.5 text-sm">
                {[
                  { label: "Moderate Products", href: "/dashboard/admin/products", icon: Package, badge: pendingProducts },
                  { label: "Sellers & Badges", href: "/dashboard/admin/sellers", icon: Store, badge: pendingSellers + pendingBadges },
                  { label: "Manage Users", href: "/dashboard/admin/users", icon: Users, badge: 0 },
                  { label: "Order Management", href: "/dashboard/admin/orders", icon: ShoppingBag, badge: 0 },
                  { label: "Payment Audit Log", href: "/dashboard/admin/payments", icon: CreditCard, badge: 0 },
                  { label: "Coupon Manager", href: "/dashboard/admin/coupons", icon: Tag, badge: 0 },
                  { label: "Review Moderation", href: "/dashboard/admin/reviews", icon: Star, badge: 0 },
                  { label: "Admin Profile", href: "/dashboard/admin/profile", icon: ShieldCheck, badge: 0 },
                ].map(({ label, href, icon: Icon, badge }) => (
                  <Link
                    key={href}
                    href={href}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300"
                  >
                    <span className="flex items-center gap-2.5 text-xs font-semibold">
                      <Icon className="h-4 w-4 text-indigo-500" />
                      {label}
                    </span>
                    {badge > 0 ? (
                      <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                        {badge}
                      </span>
                    ) : (
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Activity Lists: Pending Products + Recent Orders + Recent Users */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            {/* Pending Products */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold">Pending Products Queue</h2>
                <Link href="/dashboard/admin/products" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                  View all
                </Link>
              </div>
              {(stats?.recentPendingProducts || []).length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No pending products waiting.</p>
              ) : (
                <div className="space-y-3">
                  {stats.recentPendingProducts.map((p) => (
                    <Link
                      key={p._id}
                      href="/dashboard/admin/products"
                      className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-300 dark:border-slate-800"
                    >
                      <img src={p.thumbnail} alt={p.title} className="h-11 w-14 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold">{p.title}</p>
                        <p className="truncate text-[11px] text-slate-500">{p.sellerName} • {p.categoryName}</p>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                        {formatTk(p.price)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Orders */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold">Recent Orders</h2>
                <Link href="/dashboard/admin/orders" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                  View all
                </Link>
              </div>
              {(stats?.recentOrders || []).length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No orders placed yet.</p>
              ) : (
                <div className="space-y-3">
                  {stats.recentOrders.map((o) => (
                    <Link
                      key={o._id}
                      href="/dashboard/admin/orders"
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-300 dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold">{o.orderNumber}</p>
                        <p className="truncate text-[11px] text-slate-500">{o.buyerEmail}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-xs font-bold tabular-nums">{formatTk(o.totalAmount)}</p>
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            o.paymentStatus === "paid"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                          }`}
                        >
                          {o.paymentStatus}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Signups */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-sm font-bold">Recent Signups</h2>
                <Link href="/dashboard/admin/users" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                  View all
                </Link>
              </div>
              {(stats?.recentUsers || []).length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">No users found.</p>
              ) : (
                <div className="space-y-3">
                  {stats.recentUsers.map((u) => (
                    <Link
                      key={u._id}
                      href="/dashboard/admin/users"
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition hover:border-indigo-300 dark:border-slate-800"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <UserAvatar src={u.image} name={u.name} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{u.name}</p>
                          <p className="truncate text-[11px] text-slate-500">{u.email}</p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                        {u.role || "buyer"}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
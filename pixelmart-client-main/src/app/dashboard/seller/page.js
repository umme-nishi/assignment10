"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from "recharts";

export default function SellerDashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiFetch("/api/analytics/seller").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <DashboardShell role="seller" title="Seller Overview">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Total Products</p><p className="mt-1 text-2xl font-extrabold">{stats?.products?.total ?? 0}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Approved / Pending</p><p className="mt-1 text-2xl font-extrabold">{stats?.products?.approved ?? 0} / {stats?.products?.pending ?? 0}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Gross Sales</p><p className="mt-1 text-2xl font-extrabold">{formatTk(stats?.sales?.grossSales ?? 0)}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Net Earnings (90%)</p><p className="mt-1 text-2xl font-extrabold text-emerald-600">{formatTk(stats?.sales?.netEarnings ?? 0)}</p></div>
      </div>

      <div className="mt-6 rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-bold">Monthly Sales & Net Earnings (৳)</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={stats?.monthlyChart || []}>
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#4f46e5" strokeWidth={2.5} />
              <Line type="monotone" dataKey="earnings" stroke="#10b981" strokeWidth={2.5} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-4 text-lg font-bold">Best-Selling Products</h2>
        <div className="space-y-2.5 text-sm">
          {(stats?.bestSelling || []).map((p) => (
            <div key={p._id} className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 dark:bg-slate-800/60">
              <span className="font-semibold">{p.title}</span>
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">{p.totalSales || 0} sales • {formatTk(p.discountPrice || p.price)}</span>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}

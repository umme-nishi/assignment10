"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";

export default function BuyerDashboardPage() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    apiFetch("/api/analytics/buyer").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  return (
    <DashboardShell role="buyer" title="Buyer Overview">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Total Purchases</p><p className="mt-1 text-2xl font-extrabold">{stats?.totalPurchases ?? 0}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Total Spent</p><p className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">{formatTk(stats?.totalSpent ?? 0)}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Downloadable Assets</p><p className="mt-1 text-2xl font-extrabold">{stats?.totalDownloads ?? 0}</p></div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"><p className="text-xs text-slate-500">Reviews Given</p><p className="mt-1 text-2xl font-extrabold">{stats?.totalReviews ?? 0}</p></div>
      </div>

      <div className="mt-6 rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold">Recent Orders</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b text-xs text-slate-500 dark:border-slate-800"><tr><th className="py-2">Order ID</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>
            <tbody>
              {(stats?.recentOrders || []).map((o) => (
                <tr key={o._id} className="border-b last:border-0 dark:border-slate-800">
                  <td className="py-3 font-medium">{o.orderNumber}</td>
                  <td className="font-semibold">{formatTk(o.totalAmount)}</td>
                  <td><span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">{o.paymentStatus}</span></td>
                  <td className="text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}

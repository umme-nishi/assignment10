"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  useEffect(() => {
    apiFetch(`/api/orders/admin/all?search=${encodeURIComponent(search)}&status=${status}`)
      .then((r) => setOrders(r.data || []))
      .catch(() => {});
  }, [search, status]);

  return (
    <DashboardShell role="admin" title="Order Management">
      <div className="mb-4 flex flex-wrap gap-3">
        <input placeholder="Search Order ID or Buyer Email..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 rounded-xl border bg-white px-3.5 py-2 text-sm dark:border-slate-800 dark:bg-slate-900" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-xl border bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
          <option value="all">All Status</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-2xl border bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr><th className="py-3">Order ID</th><th>Buyer</th><th>Amount</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o._id} className="border-b last:border-0 dark:border-slate-800">
                <td className="py-3 font-bold">{o.orderNumber}</td>
                <td>{o.buyerEmail}</td>
                <td className="font-semibold">{formatTk(o.totalAmount)}</td>
                <td><span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">{o.paymentStatus}</span></td>
                <td className="text-slate-500">{new Date(o.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

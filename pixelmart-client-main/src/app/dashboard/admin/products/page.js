"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });

  const load = () => {
    apiFetch(`/api/products/admin/all?status=${statusFilter}&page=${page}&limit=8`)
      .then((r) => {
        setProducts(r.data || []);
        setPagination(r.pagination || { totalPages: 1, total: 0 });
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, [statusFilter, page]);

  const updateStatus = async (id, status) => {
    let rejectionReason = "";
    if (status === "rejected") {
      rejectionReason = window.prompt("Enter rejection reason:");
      if (!rejectionReason) return;
    }
    try {
      await apiFetch(`/api/products/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, rejectionReason }) });
      toast.success(`Product ${status}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="admin" title={`Product Moderation (${pagination.total})`}>
      <div className="mb-4 flex justify-end">
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr><th className="py-3">Product</th><th>Seller</th><th>Price</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-b last:border-0 dark:border-slate-800">
                <td className="py-3 font-bold">{p.title}</td>
                <td className="text-slate-500">{p.sellerName}</td>
                <td className="font-semibold">{formatTk(p.price)}</td>
                <td><span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold dark:bg-slate-800">{p.status}</span></td>
                <td className="space-x-1.5">
                  <button onClick={() => updateStatus(p._id, "approved")} className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Approve</button>
                  <button onClick={() => updateStatus(p._id, "rejected")} className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">Reject</button>
                  <button onClick={() => updateStatus(p._id, "archived")} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">Archive</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-xl border px-4 py-1.5 text-sm disabled:opacity-40">Prev</button>
          <span className="text-sm">Page {page} / {pagination.totalPages}</span>
          <button disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)} className="rounded-xl border px-4 py-1.5 text-sm disabled:opacity-40">Next</button>
        </div>
      )}
    </DashboardShell>
  );
}

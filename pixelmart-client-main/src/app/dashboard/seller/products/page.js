"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import { Trash2, PlusCircle, Bell } from "lucide-react";

export default function SellerProductsPage() {
  const [products, setProducts] = useState([]);

  const load = () => {
    apiFetch("/api/products/seller/mine").then((r) => setProducts(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handlePublishUpdate = async (p) => {
    const version = window.prompt("New version number (e.g., 2.2.0):", p.version || "1.1.0");
    if (!version) return;
    const updateNote = window.prompt("What changed in this update? (Buyers will be notified)");
    if (!updateNote) return;
    try {
      await apiFetch(`/api/products/${p._id}`, { method: "PATCH", body: JSON.stringify({ version, updateNote }) });
      toast.success("Update notification published to buyers!");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/products/${id}`, { method: "DELETE" });
      toast.success("Product deleted.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="seller" title="My Products">
      <div className="mb-4 flex justify-end">
        <Link href="/dashboard/seller/products/add" className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white">
          <PlusCircle className="h-4 w-4" /> Add Product
        </Link>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr><th className="py-3">Product</th><th>Category</th><th>Price</th><th>Sales</th><th>Status</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id} className="border-b last:border-0 dark:border-slate-800">
                <td className="py-3">
                  <p className="font-bold">{p.title} <span className="text-xs font-normal text-slate-400">v{p.version || "1.0.0"}</span></p>
                  {p.status === "rejected" && p.rejectionReason && (
                    <p className="text-xs text-rose-600">Rejection Reason: {p.rejectionReason}</p>
                  )}
                </td>
                <td className="text-slate-500">{p.categoryName}</td>
                <td className="font-bold">{formatTk(p.discountPrice ?? p.price)}</td>
                <td>{p.totalSales || 0}</td>
                <td>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    p.status === "approved" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" :
                    p.status === "rejected" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"
                  }`}>{p.status}</span>
                </td>
                <td className="flex items-center gap-1 py-3">
                  <button onClick={() => handlePublishUpdate(p)} title="Publish Update Notification" className="rounded-lg p-1.5 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"><Bell className="h-4 w-4" /></button>
                  <button onClick={() => handleDelete(p._id)} title="Delete" className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

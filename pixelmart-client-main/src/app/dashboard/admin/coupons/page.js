"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [code, setCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState("15");
  const [maxUses, setMaxUses] = useState("100");

  const load = () => {
    apiFetch("/api/orders/coupons").then((r) => setCoupons(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/orders/coupons", {
        method: "POST",
        body: JSON.stringify({ code, discountPercent: Number(discountPercent), maxUses: Number(maxUses) }),
      });
      toast.success("Coupon created!");
      setCode("");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="admin" title="Coupon & Discount Manager">
      <form onSubmit={handleCreate} className="mb-6 grid max-w-2xl grid-cols-1 gap-3 rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-4">
        <input required placeholder="CODE (e.g. EID25)" value={code} onChange={(e) => setCode(e.target.value)} className="rounded-xl border bg-transparent px-3 py-2 text-sm uppercase dark:border-slate-700" />
        <input required type="number" min="1" max="80" placeholder="Discount %" value={discountPercent} onChange={(e) => setDiscountPercent(e.target.value)} className="rounded-xl border bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        <input required type="number" min="1" placeholder="Max Uses" value={maxUses} onChange={(e) => setMaxUses(e.target.value)} className="rounded-xl border bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        <button className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700">Create</button>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {coupons.map((c, idx) => (
          <div key={idx} className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="font-mono text-lg font-extrabold text-indigo-600 dark:text-indigo-400">{c.code}</p>
            <p className="text-sm font-semibold">{c.discountPercent}% OFF</p>
            <p className="mt-1 text-xs text-slate-500">Used: {c.usedCount} / {c.maxUses}</p>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}

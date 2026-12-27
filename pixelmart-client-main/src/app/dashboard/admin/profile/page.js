"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import ImageUploadField from "@/components/ImageUploadField";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import { ShieldCheck, Users, Package, Clock, DollarSign } from "lucide-react";

export default function AdminProfilePage() {
  const [form, setForm] = useState({ name: "", email: "", image: "", phone: "", bio: "" });
  const [stats, setStats] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/users/me")
      .then((r) => {
        const u = r.data || {};
        setForm({
          name: u.name || "",
          email: u.email || "",
          image: u.image || "",
          phone: u.phone || "",
          bio: u.bio || "",
        });
      })
      .catch(() => {});
    apiFetch("/api/analytics/admin").then((r) => setStats(r.data)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/users/me", { method: "PATCH", body: JSON.stringify(form) });
      toast.success("Admin profile updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell role="admin" title="Administrator Profile">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
              <ShieldCheck className="h-5 w-5 text-emerald-500" /> Platform Administrator
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] font-bold uppercase text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              Full Access
            </span>
          </div>

          <ImageUploadField label="Admin Avatar" value={form.image} onChange={(val) => setForm({ ...form, image: val })} shape="circle" maxWidth={320} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold">Full Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            </div>
            <div>
              <label className="text-xs font-semibold">Admin Contact Phone</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Email (read-only)</label>
            <input value={form.email} disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800" />
          </div>

          <div>
            <label className="text-xs font-semibold">Admin Bio / Note</label>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
          </div>

          <button disabled={saving} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
            {saving ? "Saving..." : "Save Admin Profile"}
          </button>
        </form>

        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Moderation Summary</h2>
          <div className="space-y-3 text-sm">
            <p className="flex items-center justify-between"><span className="flex items-center gap-2"><Users className="h-4 w-4 text-indigo-500" /> Total Users</span><span className="font-bold">{stats?.totalUsers ?? 0}</span></p>
            <p className="flex items-center justify-between"><span className="flex items-center gap-2"><Package className="h-4 w-4 text-violet-500" /> Total Products</span><span className="font-bold">{stats?.totalProducts ?? 0}</span></p>
            <p className="flex items-center justify-between"><span className="flex items-center gap-2"><Clock className="h-4 w-4 text-amber-500" /> Pending Queue</span><span className="font-bold text-amber-500">{stats?.pendingApprovals ?? 0}</span></p>
            <p className="flex items-center justify-between"><span className="flex items-center gap-2"><DollarSign className="h-4 w-4 text-emerald-500" /> Gross Revenue</span><span className="font-bold text-emerald-600">{formatTk(stats?.grossRevenue ?? 0)}</span></p>
          </div>
          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 text-xs font-semibold dark:border-slate-800">
            <Link href="/dashboard/admin/users" className="rounded-lg bg-slate-100 px-3 py-2 text-center hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">Manage Users</Link>
            <Link href="/dashboard/admin/sellers" className="rounded-lg bg-slate-100 px-3 py-2 text-center hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">Seller Applications</Link>
            <Link href="/dashboard/admin/products" className="rounded-lg bg-slate-100 px-3 py-2 text-center hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700">Moderate Products</Link>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

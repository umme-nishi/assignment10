"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import ImageUploadField from "@/components/ImageUploadField";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import { ShoppingBag, Heart, Star, ShieldCheck } from "lucide-react";

export default function BuyerProfilePage() {
  const [form, setForm] = useState({ name: "", email: "", image: "", phone: "", bio: "", status: "active" });
  const [stats, setStats] = useState(null);
  const [wishlistCount, setWishlistCount] = useState(0);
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
          status: u.status || "active",
        });
      })
      .catch(() => {});
    apiFetch("/api/analytics/buyer").then((r) => setStats(r.data)).catch(() => {});
    apiFetch("/api/users/wishlist").then((r) => setWishlistCount((r.ids || []).length)).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/users/me", {
        method: "PATCH",
        body: JSON.stringify({ name: form.name, image: form.image, phone: form.phone, bio: form.bio }),
      });
      toast.success("Buyer profile updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell role="buyer" title="Buyer Profile">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSave} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
          <ImageUploadField label="Profile Photo" value={form.image} onChange={(val) => setForm({ ...form, image: val })} shape="circle" maxWidth={320} />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold">Full Name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            </div>
            <div>
              <label className="text-xs font-semibold">Phone Number</label>
              <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold">Email (read-only)</label>
            <input value={form.email} disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800" />
          </div>

          <div>
            <label className="text-xs font-semibold">Bio</label>
            <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Tell creators what you build..." className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
          </div>

          <button disabled={saving} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
            {saving ? "Saving..." : "Save Buyer Profile"}
          </button>
        </form>

        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">Account Snapshot</h2>
            <div className="mt-4 space-y-3 text-sm">
              <p className="flex items-center justify-between"><span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-500" /> Role</span><span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">Buyer</span></p>
              <p className="flex items-center justify-between"><span>Status</span><span className="font-semibold capitalize text-emerald-600">{form.status}</span></p>
              <p className="flex items-center justify-between"><span className="flex items-center gap-2"><ShoppingBag className="h-4 w-4 text-indigo-500" /> Purchases</span><span className="font-bold">{stats?.totalPurchases ?? 0}</span></p>
              <p className="flex items-center justify-between"><span>Total Spent</span><span className="font-bold text-indigo-600 dark:text-indigo-400">{formatTk(stats?.totalSpent ?? 0)}</span></p>
              <p className="flex items-center justify-between"><span className="flex items-center gap-2"><Heart className="h-4 w-4 text-rose-500" /> Wishlist</span><span className="font-bold">{wishlistCount}</span></p>
              <p className="flex items-center justify-between"><span className="flex items-center gap-2"><Star className="h-4 w-4 text-amber-500" /> Reviews</span><span className="font-bold">{stats?.totalReviews ?? 0}</span></p>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

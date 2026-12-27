"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import DashboardShell from "@/components/DashboardShell";
import ImageUploadField from "@/components/ImageUploadField";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import { BadgeCheck, Store, ExternalLink, Package } from "lucide-react";

export default function SellerProfilePage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    image: "",
    phone: "",
    bio: "",
    storeName: "",
    storeDescription: "",
    portfolioUrl: "",
    isVerifiedSeller: false,
  });
  const [approvedProducts, setApprovedProducts] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/users/me")
      .then((r) => {
        const u = r.data || {};
        const sp = u.sellerProfile || u.sellerApplication || {};
        setForm({
          name: u.name || "",
          email: u.email || "",
          image: u.image || "",
          phone: u.phone || "",
          bio: u.bio || "",
          storeName: sp.storeName || "",
          storeDescription: sp.storeDescription || "",
          portfolioUrl: sp.portfolioUrl || "",
          isVerifiedSeller: Boolean(u.isVerifiedSeller),
        });
      })
      .catch(() => {});

    apiFetch("/api/products/seller/mine")
      .then((r) => setApprovedProducts((r.data || []).filter((p) => p.status === "approved")))
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiFetch("/api/users/me", { method: "PATCH", body: JSON.stringify(form) });
      toast.success("Seller & Store profile updated!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell role="seller" title="Seller & Store Profile">
      <form onSubmit={handleSave} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Store className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            <h2 className="font-bold">Creator & Store Identity</h2>
          </div>
          {form.isVerifiedSeller ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <BadgeCheck className="h-4 w-4" /> Verified Creator
            </span>
          ) : (
            <Link href="/dashboard/seller/verification" className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              Request Verification Badge →
            </Link>
          )}
        </div>

        <ImageUploadField label="Creator Avatar / Logo" value={form.image} onChange={(val) => setForm({ ...form, image: val })} shape="circle" maxWidth={320} />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="text-xs font-semibold">Creator Display Name</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
          </div>
          <div>
            <label className="text-xs font-semibold">Store Name</label>
            <input value={form.storeName} onChange={(e) => setForm({ ...form, storeName: e.target.value })} placeholder="e.g., Studio Craft" className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
          </div>
          <div>
            <label className="text-xs font-semibold">Business Phone</label>
            <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
          </div>
          <div>
            <label className="text-xs font-semibold">Email (read-only)</label>
            <input value={form.email} disabled className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-800" />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Portfolio / Website URL</label>
          <input type="url" value={form.portfolioUrl} onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })} placeholder="https://github.com/yourhandle" className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">Store Description</label>
          <textarea rows={2} value={form.storeDescription} onChange={(e) => setForm({ ...form, storeDescription: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <div>
          <label className="text-xs font-semibold">Personal Bio</label>
          <textarea rows={2} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="mt-1 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
        </div>

        <button disabled={saving} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
          {saving ? "Saving..." : "Save Store Profile"}
        </button>
      </form>

      {/* Public Approved Listings */}
      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="flex items-center gap-2 font-bold">
          <Package className="h-4 w-4 text-indigo-500" /> Approved Public Listings ({approvedProducts.length})
        </h3>
        {approvedProducts.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No approved products published yet.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approvedProducts.map((p) => (
              <Link
                key={p._id}
                href={`/products/${p._id}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-indigo-500 dark:border-slate-800"
              >
                <img src={p.thumbnail} alt={p.title} className="h-14 w-20 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{p.title}</p>
                  <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">{formatTk(p.discountPrice ?? p.price)}</p>
                </div>
                <ExternalLink className="h-4 w-4 text-slate-400" />
              </Link>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

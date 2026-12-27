"use client";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import Link from "next/link";
import ImageUploadField from "@/components/ImageUploadField";

export default function BecomeSellerPage() {
  const { data: session, isPending } = useSession();
  const [profile, setProfile] = useState(null);
  const [storeName, setStoreName] = useState("");
  const [storeDescription, setStoreDescription] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [storeLogo, setStoreLogo] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadMe = () => {
    apiFetch("/api/users/me")
      .then((r) => {
        setProfile(r.data);
        if (r.data?.phone) setPhone(r.data.phone);
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (session?.user) loadMe();
  }, [session]);

  if (isPending) return <div className="p-16 text-center">Checking session...</div>;
  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-3xl font-extrabold">Become a PixelMart Seller</h1>
        <p className="mt-2 text-sm text-slate-500">Login to submit your creator store application and keep 90% of every sale.</p>
        <Link href="/login?redirect=/become-seller" className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white">
          Login to Apply
        </Link>
      </div>
    );
  }

  const appStatus = profile?.sellerApplication?.status;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/users/become-seller", {
        method: "POST",
        body: JSON.stringify({ storeName, storeDescription, portfolioUrl, phone, storeLogo }),
      });
      toast.success("Application submitted! An Admin will review it soon.");
      loadMe();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h1 className="text-2xl font-extrabold">Apply to Become a Seller</h1>
        <p className="mt-1 text-sm text-slate-500">Keep 90% net earnings on every verified digital sale.</p>

        {appStatus && (
          <div className="mt-5 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm dark:border-indigo-900 dark:bg-indigo-950/50">
            <p className="font-semibold">
              Application Status: <span className="uppercase text-indigo-700 dark:text-indigo-300">{appStatus}</span>
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Store: {profile.sellerApplication.storeName}</p>
          </div>
        )}

        {appStatus !== "approved" && (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ImageUploadField label="Store Logo" value={storeLogo} onChange={setStoreLogo} shape="circle" maxWidth={320} />
            <input required placeholder="Store Name" value={storeName} onChange={(e) => setStoreName(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-slate-700" />
            <input required type="tel" placeholder="Contact Phone (e.g., 01XXXXXXXXX)" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-slate-700" />
            <textarea required rows={4} placeholder="Describe the digital assets you create..." value={storeDescription} onChange={(e) => setStoreDescription(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-slate-700" />
            <input type="url" placeholder="Portfolio / GitHub / Dribbble URL (optional)" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-slate-700" />
            <button disabled={submitting} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
              {submitting ? "Submitting..." : "Submit Seller Application"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

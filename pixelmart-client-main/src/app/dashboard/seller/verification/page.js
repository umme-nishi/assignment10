"use client";
import { useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { BadgeCheck } from "lucide-react";

export default function SellerVerificationPage() {
  const [portfolioLink, setPortfolioLink] = useState("");
  const [identityNote, setIdentityNote] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiFetch("/api/users/seller-verification", {
        method: "POST",
        body: JSON.stringify({ portfolioLink, identityNote }),
      });
      toast.success("Verification request submitted for Admin review!");
      setPortfolioLink("");
      setIdentityNote("");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardShell role="seller" title="Verified Creator Badge">
      <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
          <BadgeCheck className="h-6 w-6" />
          <h2 className="text-lg font-bold">Request Seller Verification</h2>
        </div>
        <p className="mt-1 text-sm text-slate-500">Verified creators display a trusted checkmark badge on their store and product cards.</p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <input required type="url" placeholder="Official Portfolio / GitHub / Behance URL" value={portfolioLink} onChange={(e) => setPortfolioLink(e.target.value)} className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm dark:border-slate-700" />
          <textarea required rows={3} placeholder="Brief verification details (studio name, published work)..." value={identityNote} onChange={(e) => setIdentityNote(e.target.value)} className="w-full rounded-xl border bg-transparent px-3.5 py-2.5 text-sm dark:border-slate-700" />
          <button disabled={loading} className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">
            {loading ? "Submitting..." : "Submit Verification Request"}
          </button>
        </form>
      </div>
    </DashboardShell>
  );
}

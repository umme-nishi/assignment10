"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);

  const load = () => {
    apiFetch("/api/reviews/admin/all").then((r) => setReviews(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    const reason = window.prompt("Moderation reason for removing this review:");
    if (!reason) return;
    try {
      await apiFetch(`/api/reviews/${id}`, { method: "DELETE" });
      toast.success("Review removed.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="admin" title="Review Moderation">
      <div className="space-y-4">
        {reviews.map((r) => (
          <div key={r._id} className="flex items-start justify-between rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="font-bold">{r.productTitle}</h3>
              <p className="text-xs text-slate-500">By {r.buyerName} — {"★".repeat(r.rating)}</p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
            </div>
            <button onClick={() => handleDelete(r._id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}

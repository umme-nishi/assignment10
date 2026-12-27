"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { Trash2, Pencil } from "lucide-react";

export default function BuyerReviewsPage() {
  const [reviews, setReviews] = useState([]);

  const load = () => {
    apiFetch("/api/reviews/mine").then((r) => setReviews(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleEdit = async (r) => {
    const nextComment = window.prompt("Update your review comment:", r.comment);
    if (!nextComment) return;
    try {
      await apiFetch(`/api/reviews/${r._id}`, { method: "PATCH", body: JSON.stringify({ comment: nextComment }) });
      toast.success("Review updated.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiFetch(`/api/reviews/${id}`, { method: "DELETE" });
      toast.success("Review deleted.");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="buyer" title="My Reviews">
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">No reviews submitted yet.</div>
        ) : (
          reviews.map((r) => (
            <div key={r._id} className="flex items-start justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div>
                <h3 className="font-bold">{r.productTitle}</h3>
                <p className="mt-1 text-sm text-amber-500">{"★".repeat(r.rating)}</p>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => handleEdit(r)} className="rounded-lg p-2 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/40"><Pencil className="h-4 w-4" /></button>
                <button onClick={() => handleDelete(r._id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}

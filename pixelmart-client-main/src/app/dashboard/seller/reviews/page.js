"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";

export default function SellerReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState("");

  useEffect(() => {
    const qs = rating ? `?rating=${rating}` : "";
    apiFetch(`/api/reviews/seller/mine${qs}`).then((r) => setReviews(r.data || [])).catch(() => {});
  }, [rating]);

  return (
    <DashboardShell role="seller" title="Product Reviews">
      <div className="mb-4 flex justify-end">
        <select value={rating} onChange={(e) => setRating(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
          <option value="">All Ratings</option>
          <option value="5">5 Stars</option>
          <option value="4">4 Stars</option>
          <option value="3">3 Stars</option>
          <option value="2">2 Stars</option>
          <option value="1">1 Star</option>
        </select>
      </div>
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <div className="rounded-2xl border bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">No reviews found.</div>
        ) : (
          reviews.map((r) => (
            <div key={r._id} className="rounded-2xl border bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex justify-between">
                <h3 className="font-bold">{r.productTitle}</h3>
                <span className="text-sm text-amber-500">{"★".repeat(r.rating)}</span>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
              <p className="mt-2 text-xs text-slate-400">By {r.buyerName}</p>
            </div>
          ))
        )}
      </div>
    </DashboardShell>
  );
}

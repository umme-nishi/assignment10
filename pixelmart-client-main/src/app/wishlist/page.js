"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";
import ProductCard from "@/components/ProductCard";

export default function WishlistPage() {
  const { data: session, isPending } = useSession();
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (session?.user) {
      apiFetch("/api/users/wishlist").then((r) => setItems(r.data || [])).catch(() => {});
    }
  }, [session]);

  if (isPending) return <div className="p-16 text-center">Loading...</div>;
  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Your Wishlist</h1>
        <p className="mt-2 text-sm text-slate-500">Login to view and manage your saved digital products.</p>
        <Link href="/login?redirect=/wishlist" className="mt-5 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">Login</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold">Saved Wishlist ({items.length})</h1>
      {items.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-slate-500">You haven&apos;t saved any digital products yet.</p>
          <Link href="/explore" className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">Browse Products</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}

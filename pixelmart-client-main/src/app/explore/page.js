"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { Search, SlidersHorizontal } from "lucide-react";

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);

  const search = searchParams.get("search") || "";
  const category = searchParams.get("category") || "all";
  const fileType = searchParams.get("fileType") || "all";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const rating = searchParams.get("rating") || "";
  const sort = searchParams.get("sort") || "recent";
  const page = searchParams.get("page") || "1";

  const updateQuery = (patch) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([k, v]) => {
      if (!v || v === "all") params.delete(k);
      else params.set(k, v);
    });
    if (!patch.page) params.set("page", "1");
    router.push(`/explore?${params.toString()}`);
  };

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({ search, category, fileType, minPrice, maxPrice, rating, sort, page, limit: "9" }).toString();
    apiFetch(`/api/products?${qs}`)
      .then((res) => {
        setProducts(res.data || []);
        setPagination(res.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .finally(() => setLoading(false));
  }, [search, category, fileType, minPrice, maxPrice, rating, sort, page]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">Explore Digital Products</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Showing {pagination.total} approved assets.</p>
        </div>
        <button
          onClick={() => router.push("/explore")}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" /> Reset Filters
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            defaultValue={search}
            onKeyDown={(e) => e.key === "Enter" && updateQuery({ search: e.target.value })}
            placeholder="Search keyword & press Enter..."
            className="w-full rounded-xl border border-slate-200 bg-transparent py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700"
          />
        </div>
        <select value={category} onChange={(e) => updateQuery({ category: e.target.value })} className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="all">All Categories</option>
          <option value="Website Templates">Website Templates</option>
          <option value="UI Kits">UI Kits</option>
          <option value="Source Code">Source Code</option>
          <option value="Illustrations">Illustrations</option>
          <option value="E-Books">E-Books</option>
          <option value="Presentations">Presentations</option>
        </select>
        <select value={fileType} onChange={(e) => updateQuery({ fileType: e.target.value })} className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="all">All File Types</option>
          <option value="ZIP">ZIP</option>
          <option value="FIGMA">FIGMA</option>
          <option value="PDF">PDF</option>
          <option value="SVG">SVG</option>
          <option value="PPTX">PPTX</option>
        </select>
        <select value={rating} onChange={(e) => updateQuery({ rating: e.target.value })} className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="">Any Rating</option>
          <option value="4">4★ & up</option>
          <option value="4.5">4.5★ & up</option>
        </select>
        <select value={sort} onChange={(e) => updateQuery({ sort: e.target.value })} className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="recent">Recently Added</option>
          <option value="popular">Best Selling</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
        <input
          type="number"
          min="0"
          defaultValue={minPrice}
          onBlur={(e) => updateQuery({ minPrice: e.target.value })}
          placeholder="Min Price (৳)"
          className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700"
        />
        <input
          type="number"
          min="0"
          defaultValue={maxPrice}
          onBlur={(e) => updateQuery({ maxPrice: e.target.value })}
          placeholder="Max Price (৳)"
          className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700"
        />
      </div>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />)}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-12 rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <h3 className="text-lg font-bold">No products matched your filters</h3>
          <button onClick={() => router.push("/explore")} className="mt-4 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="mt-10 flex items-center justify-center gap-3">
          <button
            disabled={pagination.page <= 1}
            onClick={() => updateQuery({ page: String(pagination.page - 1) })}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => updateQuery({ page: String(pagination.page + 1) })}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<div className="p-12 text-center">Loading products...</div>}>
      <ExploreContent />
    </Suspense>
  );
}

"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { BadgeCheck, ExternalLink, Package, Star, TrendingUp, Calendar, ArrowLeft } from "lucide-react";

function getSafeUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (/^www\./i.test(value) || /^[a-z0-9.-]+\.[a-z]{2,}/i.test(value)) {
    return `https://${value}`;
  }
  return "";
}

function getInitials(name) {
  return String(name || "C")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export default function CreatorProfilePage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setLoading(true);
    setImgBroken(false);
    apiFetch(`/api/users/creators/${id}`)
      .then((res) => setData(res.data || null))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  if (!data?.creator) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold">Creator not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This creator profile does not exist or has no published assets yet.
        </p>
        <Link href="/explore" className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">
          Explore Marketplace
        </Link>
      </div>
    );
  }

  const { creator, products = [] } = data;
  const portfolio = getSafeUrl(creator.portfolioUrl);
  const joined = creator.joinedAt
    ? new Date(creator.joinedAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
    : "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        href="/explore"
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Explore
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {creator.image && !imgBroken ? (
              <img
                src={creator.image}
                alt={creator.name}
                onError={() => setImgBroken(true)}
                className="h-20 w-20 shrink-0 rounded-2xl border border-slate-200 object-cover dark:border-slate-700"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-2xl font-extrabold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {getInitials(creator.storeName || creator.name)}
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
                  {creator.storeName || creator.name}
                </h1>
                {creator.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <BadgeCheck className="h-4 w-4" /> Verified Creator
                  </span>
                )}
              </div>
              {creator.storeName && (
                <p className="mt-0.5 text-sm font-medium text-slate-500 dark:text-slate-400">by {creator.name}</p>
              )}
              <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
                {creator.storeDescription || creator.bio || "Independent digital asset creator on PixelMart."}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                {joined && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" /> Joined {joined}
                  </span>
                )}
                {portfolio && (
                  <a
                    href={portfolio}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Portfolio Website
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="grid shrink-0 grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
              <Package className="mx-auto h-4 w-4 text-indigo-500" />
              <p className="mt-1 text-lg font-extrabold">{creator.productCount}</p>
              <p className="text-[11px] text-slate-500">Assets</p>
            </div>
            <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
              <TrendingUp className="mx-auto h-4 w-4 text-emerald-500" />
              <p className="mt-1 text-lg font-extrabold">{creator.totalSales}</p>
              <p className="text-[11px] text-slate-500">Sales</p>
            </div>
            <div className="rounded-2xl bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
              <Star className="mx-auto h-4 w-4 text-amber-500" />
              <p className="mt-1 text-lg font-extrabold">{creator.averageRating || "—"}</p>
              <p className="text-[11px] text-slate-500">Rating</p>
            </div>
          </div>
        </div>
      </div>

      <h2 className="mb-6 mt-10 text-2xl font-extrabold text-slate-900 dark:text-white">
        Published Digital Assets ({products.length})
      </h2>
      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          No approved products published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
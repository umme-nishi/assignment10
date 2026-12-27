"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, ArrowRight, Heart, GitCompare, BadgeCheck } from "lucide-react";
import { formatTk } from "@/lib/format";
import { useApp } from "@/context/AppContext";

export default function ProductCard({ product }) {
  const { wishlistIds, toggleWishlist, compare, toggleCompare } = useApp();
  const hasDiscount = product.discountPrice && product.discountPrice < product.price;
  const isSaved = wishlistIds.includes(product._id);
  const isCompared = compare.some((p) => p._id === product._id);

  return (
    <motion.div
      whileHover={{ y: -5 }}
      transition={{ duration: 0.2 }}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition hover:shadow-xl dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
        <img
          src={product.thumbnail}
          alt={product.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur dark:bg-slate-900/90 dark:text-indigo-300">
          {product.categoryName}
        </span>

        <div className="absolute right-3 top-3 flex gap-1.5">
          <button
            onClick={() => toggleWishlist(product._id)}
            title="Save to Wishlist"
            className={`rounded-full p-2 backdrop-blur transition ${
              isSaved ? "bg-rose-500 text-white" : "bg-white/90 text-slate-700 hover:bg-white dark:bg-slate-900/90 dark:text-slate-200"
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
          </button>
          <button
            onClick={() => toggleCompare(product)}
            title="Compare Product"
            className={`rounded-full p-2 backdrop-blur transition ${
              isCompared ? "bg-indigo-600 text-white" : "bg-white/90 text-slate-700 hover:bg-white dark:bg-slate-900/90 dark:text-slate-200"
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-1 text-lg font-bold text-slate-900 dark:text-white">{product.title}</h3>
        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
          by {product.sellerName || "Creator"}
          {product.sellerVerified && <BadgeCheck className="h-3.5 w-3.5 text-indigo-500" title="Verified Creator" />}
        </p>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-1 text-sm text-amber-500">
            <Star className="h-4 w-4 fill-amber-400" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">{product.averageRating || "4.8"}</span>
            <span className="text-xs text-slate-400">({product.reviewCount || 0})</span>
          </div>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {product.fileType}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white">
              {formatTk(hasDiscount ? product.discountPrice : product.price)}
            </span>
            {hasDiscount && (
              <span className="text-xs text-slate-400 line-through">{formatTk(product.price)}</span>
            )}
          </div>
          <Link
            href={`/products/${product._id}`}
            className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
          >
            View Details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

"use client";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import {
  Star,
  ShieldCheck,
  FileText,
  HardDrive,
  CheckCircle2,
  ExternalLink,
  ShoppingCart,
  Heart,
  GitCompare,
  BadgeCheck,
  Calendar,
} from "lucide-react";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const { addToCart, toggleWishlist, wishlistIds, toggleCompare } = useApp();
  const [product, setProduct] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = () => {
    setLoading(true);
    apiFetch(`/api/products/${id}`)
      .then((res) => {
        setProduct(res.data);
        setActiveImage(res.data?.thumbnail || "");
      })
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProduct();
  }, [id]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const list = [product.thumbnail, ...(Array.isArray(product.previewImages) ? product.previewImages : [])]
      .map((u) => String(u || "").trim())
      .filter(Boolean);
    return [...new Set(list)];
  }, [product]);

  const handleBuyNow = async () => {
    if (!session?.user) {
      toast.info("Please login to purchase this product.");
      router.push(`/login?redirect=/products/${id}`);
      return;
    }
    setBuying(true);
    try {
      const res = await apiFetch("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({ productIds: [product._id] }),
      });
      if (res.checkoutUrl) window.location.href = res.checkoutUrl;
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBuying(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!session?.user) {
      router.push(`/login?redirect=/products/${id}`);
      return;
    }
    setSubmittingReview(true);
    try {
      await apiFetch("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ productId: product._id, rating, comment }),
      });
      toast.success("Review submitted!");
      setComment("");
      loadProduct();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-3xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-extrabold">Product not found</h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          This product may have been removed or is not yet approved for public viewing.
        </p>
        <Link href="/explore" className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">
          Explore Products
        </Link>
      </div>
    );
  }

  const hasDiscount = product.discountPrice && product.discountPrice < product.price;
  const finalPrice = hasDiscount ? product.discountPrice : product.price;
  const discountAmount = hasDiscount ? product.price - product.discountPrice : 0;
  const isSaved = wishlistIds.includes(product._id);
  const lastUpdated = product.updatedAt || product.createdAt;
  const creatorHref = `/creators/${encodeURIComponent(product.sellerId || "")}`;
  const isOwner = Boolean(session?.user?.id && product.sellerId === session.user.id);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {product.status && product.status !== "approved" && (
        <div className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Preview Mode: This product status is <span className="font-bold uppercase">{product.status}</span> and is only visible to Admin and its Seller.
        </div>
      )}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <img
            src={activeImage || product.thumbnail}
            alt={product.title}
            className="aspect-[16/10] w-full rounded-3xl border border-slate-200 object-cover shadow-md dark:border-slate-800"
          />

          {/* Preview Images Gallery */}
          {gallery.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`relative h-20 w-32 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    (activeImage || product.thumbnail) === imgUrl
                      ? "border-indigo-600 ring-2 ring-indigo-500/30"
                      : "border-slate-200 opacity-75 hover:opacity-100 dark:border-slate-800"
                  }`}
                >
                  <img src={imgUrl} alt={`${product.title} preview ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {product.categoryName}
            </span>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
              v{product.version || "1.0.0"}
            </span>
            {(product.tags || []).map((t) => (
              <span key={t} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                #{t}
              </span>
            ))}
          </div>

          <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">{product.title}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-slate-500 dark:text-slate-400">
            <Link href={creatorHref} className="inline-flex items-center gap-1.5 font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
              by {product.sellerName || "Creator"}
              {product.sellerVerified && <BadgeCheck className="h-4 w-4 text-indigo-500" />}
            </Link>
            {lastUpdated && (
              <span className="inline-flex items-center gap-1.5 text-xs">
                <Calendar className="h-3.5 w-3.5" /> Updated {new Date(lastUpdated).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
              </span>
            )}
          </div>

          <p className="mt-4 text-base font-medium text-slate-700 dark:text-slate-200">{product.shortDescription}</p>
          {product.fullDescription && product.fullDescription !== product.shortDescription && (
            <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-600 dark:text-slate-300">
              {product.fullDescription}
            </p>
          )}

          {product.livePreviewUrl && (
            <div className="mt-6">
              <a
                href={product.livePreviewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300"
              >
                <ExternalLink className="h-4 w-4" /> Open Live Preview
              </a>
            </div>
          )}

          {/* Reviews */}
          <div className="mt-12 border-t border-slate-200 pt-8 dark:border-slate-800">
            <h2 className="text-xl font-bold">Verified Customer Reviews ({product.reviews?.length || 0})</h2>

            {isOwner ? (
              <p className="mt-4 rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
                Sellers cannot review their own products.
              </p>
            ) : (
              <form onSubmit={handleReviewSubmit} className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <p className="text-sm font-semibold">Write a Review (Verified Buyers Only)</p>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <select
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value={5}>5 Stars - Excellent</option>
                    <option value={4}>4 Stars - Good</option>
                    <option value={3}>3 Stars - Average</option>
                    <option value={2}>2 Stars - Fair</option>
                    <option value={1}>1 Star - Poor</option>
                  </select>
                  <input
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your feedback on this asset..."
                    className="flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700"
                  />
                  <button
                    disabled={submittingReview}
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-indigo-600"
                  >
                    {submittingReview ? "Posting..." : "Post Review"}
                  </button>
                </div>
              </form>
            )}

            <div className="mt-6 space-y-4">
              {product.reviews?.length ? (
                product.reviews.map((r) => (
                  <div key={r._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{r.buyerName}</span>
                      <span className="text-sm text-amber-500">{"★".repeat(r.rating)}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{r.comment}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-slate-500">No reviews yet. Be the first verified buyer to review!</p>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Order Summary */}
        <div>
          <div className="sticky top-24 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/40 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Order Summary</p>
            <div className="mt-3 space-y-2 border-b border-slate-100 pb-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatTk(product.price)}</span>
              </div>
              {hasDiscount && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount</span>
                  <span>-{formatTk(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 text-xl font-extrabold text-slate-900 dark:text-white">
                <span>Final Amount</span>
                <span>{formatTk(finalPrice)}</span>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-500" /> Rating: {product.averageRating || "—"} / 5
              </p>
              <p className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-indigo-500" /> File Type: {product.fileType}
              </p>
              <p className="flex items-center gap-2">
                <HardDrive className="h-4 w-4 text-indigo-500" /> File Size: {product.fileSize}
              </p>
              {lastUpdated && (
                <p className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-500" /> Last Updated: {new Date(lastUpdated).toLocaleDateString("en-GB")}
                </p>
              )}
              <p className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-500" /> Creator:{" "}
                <Link href={creatorHref} className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400">
                  {product.sellerName}
                  {product.sellerVerified && <BadgeCheck className="h-4 w-4 text-indigo-500" />}
                </Link>
              </p>
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> License Key + PDF Invoice Included
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              <button
                onClick={handleBuyNow}
                disabled={buying || product.status !== "approved"}
                className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {buying ? "Redirecting to Checkout..." : `Buy Now — ${formatTk(finalPrice)}`}
              </button>
              <button
                onClick={() => addToCart(product)}
                disabled={product.status !== "approved"}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <ShoppingCart className="h-4 w-4" /> Add to Cart
              </button>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => toggleWishlist(product._id)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <Heart className={`h-3.5 w-3.5 ${isSaved ? "fill-rose-500 text-rose-500" : ""}`} /> {isSaved ? "Saved" : "Wishlist"}
                </button>
                <button
                  onClick={() => toggleCompare(product)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <GitCompare className="h-3.5 w-3.5" /> Compare
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
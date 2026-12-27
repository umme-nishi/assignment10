"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { useApp } from "@/context/AppContext";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import { Trash2, Tag, ShieldCheck } from "lucide-react";

export default function CheckoutPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { cart, removeFromCart, clearCart } = useApp();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [checkingOut, setCheckingOut] = useState(false);

  const subtotal = cart.reduce((s, p) => s + Number(p.price || 0), 0);
  const afterProductDiscount = cart.reduce((s, p) => s + Number(p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price), 0);
  const couponSaving = appliedCoupon ? Math.round(afterProductDiscount * (appliedCoupon.discountPercent / 100)) : 0;
  const finalTotal = Math.max(0, afterProductDiscount - couponSaving);

  const handleApplyCoupon = async () => {
    if (!session?.user) return toast.info("Login first to apply coupons.");
    if (!couponInput.trim()) return;
    try {
      const res = await apiFetch("/api/orders/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: couponInput }),
      });
      setAppliedCoupon(res.data);
      toast.success(`Coupon ${res.data.code} applied (${res.data.discountPercent}% off)!`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCheckout = async () => {
    if (!session?.user) {
      router.push("/login?redirect=/checkout");
      return;
    }
    setCheckingOut(true);
    try {
      const res = await apiFetch("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({
          productIds: cart.map((p) => p._id),
          couponCode: appliedCoupon?.code || "",
        }),
      });
      clearCart();
      if (res.checkoutUrl) window.location.href = res.checkoutUrl;
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCheckingOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold">Cart & Checkout</h1>
      {cart.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-slate-500">Your cart is empty.</p>
          <Link href="/explore" className="mt-4 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">Explore Assets</Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.map((p) => (
              <div key={p._id} className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center gap-4">
                  <img src={p.thumbnail} alt={p.title} className="h-16 w-24 rounded-xl object-cover" />
                  <div>
                    <h3 className="font-bold">{p.title}</h3>
                    <p className="text-xs text-slate-500">{p.categoryName} • {p.fileType}</p>
                    <p className="mt-1 font-bold text-indigo-600 dark:text-indigo-400">{formatTk(p.discountPrice || p.price)}</p>
                  </div>
                </div>
                <button onClick={() => removeFromCart(p._id)} className="rounded-lg p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-bold">Order Summary</h2>
            <div className="mt-4 flex gap-2">
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon (try WELCOME10)"
                className="flex-1 rounded-xl border border-slate-200 bg-transparent px-3 py-2 text-xs uppercase dark:border-slate-700"
              />
              <button onClick={handleApplyCoupon} className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white dark:bg-indigo-600">
                <Tag className="h-3.5 w-3.5" /> Apply
              </button>
            </div>

            <div className="mt-5 space-y-2 border-y border-slate-100 py-4 text-sm dark:border-slate-800">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatTk(subtotal)}</span></div>
              <div className="flex justify-between text-emerald-600"><span>Total Discount</span><span>-{formatTk(subtotal - finalTotal)}</span></div>
              <div className="flex justify-between pt-2 text-lg font-extrabold"><span>Final Amount</span><span>{formatTk(finalTotal)}</span></div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={checkingOut}
              className="mt-5 w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {checkingOut ? "Processing..." : `Pay ${formatTk(finalTotal)}`}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Verified Backend Checkout
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

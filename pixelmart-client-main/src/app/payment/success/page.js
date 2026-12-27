"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { useApp } from "@/context/AppContext";
import { CheckCircle2, AlertCircle, Printer, KeyRound, RefreshCw, Loader2 } from "lucide-react";

function SuccessContent() {
  const params = useSearchParams();
  const orderId = params.get("order_id");
  const sessionId = params.get("session_id");
  const { clearCart } = useApp();

  const startedRef = useRef(false);
  const [status, setStatus] = useState("verifying"); // verifying | done | error
  const [errorMsg, setErrorMsg] = useState("");
  const [order, setOrder] = useState(null);

  const verify = useCallback(async () => {
    if (!orderId) {
      setStatus("error");
      setErrorMsg("Missing order ID in the callback URL.");
      return;
    }

    setStatus("verifying");
    setErrorMsg("");
    try {
      const res = await apiFetch("/api/orders/verify-payment", {
        method: "POST",
        body: JSON.stringify({ orderId, sessionId }),
      });
      setOrder(res.data || null);
      setStatus("done");
      clearCart();
    } catch (err) {
      setStatus("error");
      setErrorMsg(err.message || "Could not verify your payment.");
    }
  }, [orderId, sessionId, clearCart]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    verify();
  }, [verify]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900">
        <div className="text-center">
          {status === "verifying" ? (
            <Loader2 className="mx-auto h-14 w-14 animate-spin text-indigo-600" />
          ) : status === "error" ? (
            <AlertCircle className="mx-auto h-14 w-14 text-rose-500" />
          ) : (
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          )}

          <h1 className="mt-4 text-3xl font-extrabold">
            {status === "verifying"
              ? "Verifying payment..."
              : status === "error"
              ? "Payment verification failed"
              : "Payment Successful!"}
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {status === "error"
              ? errorMsg
              : status === "verifying"
              ? "Confirming your transaction with our server."
              : "Your digital assets, license keys, and invoice are ready below."}
          </p>
        </div>

        {order && (
          <div className="mt-8 border-t border-slate-200 pt-6 dark:border-slate-800">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <div>
                <p className="font-bold">Invoice: {order.orderNumber}</p>
                <p className="text-xs text-slate-500">
                  Buyer: {order.buyerName} ({order.buyerEmail})
                </p>
                {order.transactionId && (
                  <p className="mt-1 font-mono text-[11px] text-slate-500">
                    Tx ID: {order.transactionId} ({order.paymentGateway || "stripe"})
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-bold text-emerald-600">PAID — {formatTk(order.totalAmount)}</p>
                <p className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleString()}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {(order.items || []).map((item, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="flex justify-between font-semibold">
                    <span>{item.title}</span>
                    <span>{formatTk(item.grossSale)}</span>
                  </div>
                  <p className="mt-1.5 flex items-center gap-1.5 font-mono text-xs text-indigo-600 dark:text-indigo-400">
                    <KeyRound className="h-3.5 w-3.5" /> License Key: {item.licenseKey}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
          {status === "error" ? (
            <>
              <button
                onClick={verify}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <RefreshCw className="h-4 w-4" /> Retry Verification
              </button>
              <Link
                href="/checkout"
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold dark:border-slate-700"
              >
                Back to Checkout
              </Link>
            </>
          ) : (
            <>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold dark:border-slate-700"
              >
                <Printer className="h-4 w-4" /> Print / Save PDF Invoice
              </button>
              <Link
                href="/dashboard/buyer/purchases"
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Go to My Purchases
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="p-16 text-center">Loading...</div>}>
      <SuccessContent />
    </Suspense>
  );
}
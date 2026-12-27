import Link from "next/link";
import { XCircle } from "lucide-react";

export default function PaymentFailedPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <XCircle className="mx-auto h-14 w-14 text-rose-500" />
      <h1 className="mt-4 text-3xl font-extrabold">Payment Failed</h1>
      <p className="mt-2 text-sm text-slate-500">Your payment could not be completed. Please verify your payment details and try again.</p>
      <Link href="/checkout" className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white">
        Return to Checkout
      </Link>
    </div>
  );
}

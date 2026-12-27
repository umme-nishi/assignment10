import Link from "next/link";

export default function PaymentCancelledPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="text-3xl font-extrabold">Payment Cancelled</h1>
      <p className="mt-2 text-sm text-slate-500">No charges were made. You can resume checkout anytime.</p>
      <Link href="/explore" className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white">
        Back to Explore
      </Link>
    </div>
  );
}

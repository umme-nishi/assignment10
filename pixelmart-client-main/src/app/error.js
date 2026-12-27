"use client";
export default function Error({ error, reset }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <h2 className="text-2xl font-bold">Something went wrong</h2>
      <p className="mt-2 text-sm text-slate-500">{error?.message || "Unexpected error occurred."}</p>
      <button onClick={() => reset()} className="mt-5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">
        Try Again
      </button>
    </div>
  );
}

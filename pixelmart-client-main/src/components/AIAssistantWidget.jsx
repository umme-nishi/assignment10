"use client";
import { useState } from "react";
import Link from "next/link";
import { Sparkles, X, Send, Loader2 } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";

export default function AIAssistantWidget() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch("/api/ai/recommend", {
        method: "POST",
        body: JSON.stringify({ query }),
      });
      setResult(res);
    } catch (err) {
      setError(err.message || "AI service is currently unavailable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:w-96">
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Sparkles className="h-4 w-4" /> PixelMart AI Assistant
            </div>
            <button onClick={() => setOpen(false)} aria-label="Close AI Assistant">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto p-4 text-sm">
            {!result && !error && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                কী ধরনের টেমপ্লেট, UI কিট, ই-বুক বা সোর্স কোড খুঁজছেন লিখুন — আমি আসল প্রোডাক্ট সাজেস্ট করব।
              </p>
            )}
            {error && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600 dark:bg-rose-950/50 dark:text-rose-300">
                {error}
              </p>
            )}
            {result && (
              <div className="space-y-2.5">
                <p className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-medium text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                  {result.summary}
                </p>
                {(result.recommendations || []).map((p) => (
                  <Link
                    key={p._id}
                    href={`/products/${p._id}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-xl border border-slate-200 p-2 transition hover:border-indigo-500 dark:border-slate-700"
                  >
                    <img src={p.thumbnail} alt={p.title} className="h-12 w-16 rounded-lg object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">{p.title}</p>
                      <p className="text-[11px] text-slate-500">{p.categoryName}</p>
                      <p className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                        {formatTk(p.discountPrice ?? p.price)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <form onSubmit={handleAsk} className="flex gap-2 border-t border-slate-100 p-3 dark:border-slate-800">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Next.js dashboard or ebook..."
              className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700"
            />
            <button
              disabled={loading}
              className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3 py-2 text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="ml-auto flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-xl transition hover:scale-105"
      >
        {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        <span className="hidden sm:inline">{open ? "Close AI" : "AI Assistant"}</span>
      </button>
    </div>
  );
}

"use client";
import { useState } from "react";
import { apiFetch } from "@/lib/api";
import ProductCard from "./ProductCard";
import { Sparkles, Loader2 } from "lucide-react";

export default function AIRecommender() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleRecommend = async (e) => {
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
      setError(err.message || "AI service is temporarily unavailable.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-gradient-to-br from-indigo-900 via-violet-900 to-slate-950 p-8 text-white shadow-2xl sm:p-10">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" /> AI Product Finder
          </span>
          <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">Describe your project — AI picks the best assets</h2>
          <p className="mt-2 text-sm text-indigo-100/80">
            Powered by our Express AI backend analyzing real approved PixelMart digital assets.
          </p>
        </div>

        <form onSubmit={handleRecommend} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., I need a Next.js SaaS dashboard or a Figma fintech UI kit..."
            className="flex-1 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder-indigo-200/70 outline-none backdrop-blur focus:border-white/50"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-950 transition hover:bg-indigo-50 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {loading ? "Analyzing..." : "Ask AI"}
          </button>
        </form>

        {error && <p className="mt-4 rounded-xl bg-rose-500/20 px-4 py-2 text-sm text-rose-100">{error}</p>}

        {result && (
          <div className="mt-8">
            <p className="mb-4 text-sm font-medium text-indigo-100">{result.summary}</p>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {result.recommendations?.map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

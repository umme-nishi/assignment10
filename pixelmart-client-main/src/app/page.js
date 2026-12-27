"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, ShieldCheck, Zap, Layers, Award, ArrowRight, BadgeCheck, Code2, Palette, BookOpen, Presentation } from "lucide-react";
import { apiFetch } from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import AIRecommender from "@/components/AIRecommender";

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [creators, setCreators] = useState([]);
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    apiFetch("/api/products/featured").then((r) => setFeatured(r.data || [])).catch(() => {});
    apiFetch("/api/products/trending").then((r) => setTrending(r.data || [])).catch(() => {});
    apiFetch("/api/products/recent").then((r) => setRecent(r.data || [])).catch(() => {});
    apiFetch("/api/users/creators").then((r) => setCreators(r.data || [])).catch(() => {});
    apiFetch("/api/reviews/latest").then((r) => setReviews(r.data || [])).catch(() => {});
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    router.push(`/explore?search=${encodeURIComponent(search.trim())}`);
  };

  return (
    <div>
      {/* Hero Section with Digital Asset Visual Preview */}
      <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50/80 via-white to-slate-50 pb-20 pt-14 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-indigo-100 px-4 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                Multi-Vendor Digital Marketplace • Instant ৳ Checkout
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
                Ship Faster with <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">Premium Digital Assets</span>
              </h1>
              <p className="mt-5 max-w-2xl text-base text-slate-600 dark:text-slate-300 sm:text-lg">
                Discover admin-verified website templates, Figma UI kits, MERN source code, 3D illustrations, and technical e-books from independent creators.
              </p>

              <form onSubmit={handleSearch} className="mt-8 flex max-w-xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-indigo-500/5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row">
                <div className="flex flex-1 items-center gap-2.5 px-3">
                  <Search className="h-5 w-5 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Next.js, Figma, SaaS, e-books..."
                    className="w-full bg-transparent py-2 text-sm outline-none dark:text-white"
                  />
                </div>
                <button type="submit" className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">
                  Search
                </button>
              </form>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href="/explore" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700">
                  Explore Products <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/become-seller" className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  Become a Seller (90% Share)
                </Link>
              </div>
            </motion.div>

            {/* Visual Preview Grid of Digital Asset Types */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="grid grid-cols-2 gap-4 lg:col-span-5"
            >
              {[
                { icon: Code2, title: "Source Code", sub: "Next.js & MERN", color: "from-indigo-500 to-blue-600" },
                { icon: Palette, title: "UI Kits", sub: "Figma Systems", color: "from-violet-500 to-purple-600" },
                { icon: BookOpen, title: "E-Books", sub: "PDF Guides", color: "from-emerald-500 to-teal-600" },
                { icon: Presentation, title: "Pitch Decks", sub: "PPTX & Slides", color: "from-amber-500 to-orange-600" },
              ].map(({ icon: Icon, title, sub, color }) => (
                <Link
                  key={title}
                  href={`/explore?category=${encodeURIComponent(title === "Pitch Decks" ? "Presentations" : title)}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-sm`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-bold text-slate-900 dark:text-white">{title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{sub}</p>
                </Link>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      {/* Featured Products (6 Approved) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">Featured Products</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Hand-picked, admin-approved digital resources.</p>
          </div>
          <Link href="/explore" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">View All</Link>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* AI Recommender */}
      <AIRecommender />

      {/* Trending Products */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">Trending Products</h2>
        <p className="mb-8 mt-1 text-sm text-slate-500 dark:text-slate-400">Best-selling assets ranked dynamically by verified sales.</p>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trending.slice(0, 3).map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Extra Section 1: Recently Added */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">Recently Added</h2>
        <p className="mb-8 mt-1 text-sm text-slate-500 dark:text-slate-400">Freshly approved uploads from our creator community.</p>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {recent.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      </section>

      {/* Extra Section 2: How It Works */}
      <section className="bg-white py-16 dark:bg-slate-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-center text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">How PixelMart Works</h2>
          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { step: "01", title: "Discover & Compare", desc: "Use smart filters, AI recommendations, or side-by-side comparison to pick the right asset." },
              { step: "02", title: "Secure ৳ Checkout", desc: "Apply coupon codes (try WELCOME10) and complete verified checkout via Stripe." },
              { step: "03", title: "Instant License & Updates", desc: "Receive your unique license key, printable PDF invoice, and lifetime product update alerts." },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-extrabold tracking-widest text-indigo-600 dark:text-indigo-400">STEP {item.step}</span>
                <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose PixelMart */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="text-center text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">Why Choose PixelMart?</h2>
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, title: "Verified Purchases", desc: "Server-side payment validation & unique license keys." },
            { icon: Zap, title: "Instant Downloads", desc: "Private storage access unlocked immediately after checkout." },
            { icon: Layers, title: "90% Creator Share", desc: "Sellers keep 90% of every sale with transparent analytics." },
            { icon: Award, title: "Quality Moderated", desc: "Every digital asset is manually approved by Admins." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <Icon className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
              <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Creators */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">Featured Creators</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {creators.map((c) => (
            <div key={c._id} className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <img src={c.image || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200"} alt={c.name} className="h-12 w-12 rounded-full object-cover" />
              <div>
                <h3 className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                  {c.name}
                  {c.verified && <BadgeCheck className="h-4 w-4 text-indigo-500" />}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{c.productCount} published assets</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews */}
      <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">Customer Reviews</h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {reviews.slice(0, 4).map((r) => (
            <div key={r._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm text-amber-500">{"★".repeat(r.rating)}</p>
              <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">&ldquo;{r.comment}&rdquo;</p>
              <p className="mt-4 text-xs font-bold text-slate-900 dark:text-white">{r.buyerName}</p>
              <p className="text-xs text-slate-400">{r.productTitle}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

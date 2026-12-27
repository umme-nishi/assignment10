"use client";
import Link from "next/link";
import { useApp } from "@/context/AppContext";
import { formatTk } from "@/lib/format";
import { X } from "lucide-react";

export default function ComparePage() {
  const { compare, toggleCompare } = useApp();

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold">Compare Products ({compare.length}/3)</h1>
      {compare.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-slate-500">Select up to 3 products using the compare icon on any product card.</p>
          <Link href="/explore" className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">Explore Products</Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b dark:border-slate-800">
                <th className="p-4 text-xs uppercase text-slate-500">Feature</th>
                {compare.map((p) => (
                  <th key={p._id} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{p.title}</span>
                      <button onClick={() => toggleCompare(p)} className="rounded p-1 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-b dark:border-slate-800"><td className="p-4 font-semibold">Price</td>{compare.map((p) => <td key={p._id} className="p-4 font-bold text-indigo-600">{formatTk(p.discountPrice || p.price)}</td>)}</tr>
              <tr className="border-b dark:border-slate-800"><td className="p-4 font-semibold">Category</td>{compare.map((p) => <td key={p._id} className="p-4">{p.categoryName}</td>)}</tr>
              <tr className="border-b dark:border-slate-800"><td className="p-4 font-semibold">File Type</td>{compare.map((p) => <td key={p._id} className="p-4">{p.fileType}</td>)}</tr>
              <tr className="border-b dark:border-slate-800"><td className="p-4 font-semibold">File Size</td>{compare.map((p) => <td key={p._id} className="p-4">{p.fileSize}</td>)}</tr>
              <tr className="border-b dark:border-slate-800"><td className="p-4 font-semibold">Rating</td>{compare.map((p) => <td key={p._id} className="p-4">★ {p.averageRating || "4.8"}</td>)}</tr>
              <tr><td className="p-4 font-semibold">Action</td>{compare.map((p) => <td key={p._id} className="p-4"><Link href={`/products/${p._id}`} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">View</Link></td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

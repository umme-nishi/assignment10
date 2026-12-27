"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  CreditCard,
  Download,
  Eye,
  FileText,
  Inbox,
  Loader2,
  Percent,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Store,
  Users,
  Wallet,
  X,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const fmt = (value) => formatTk(Number(Number(value || 0).toFixed(2)));

const formatDateTime = (raw) => {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDateShort = (raw) => {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

async function downloadFromApi(path, fallbackFilename) {
  const res = await fetch(`${API_URL}${path}`, {
    method: "GET",
    credentials: "include",
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || `Download failed (${res.status})`);
  }

  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || fallbackFilename;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

function StatusBadge({ status }) {
  if (status === "paid") {
    return (
      <span className="inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
        Paid
      </span>
    );
  }
  if (status === "failed" || status === "cancelled") {
    return (
      <span className="inline-block rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
        {status}
      </span>
    );
  }
  return (
    <span className="inline-block rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
      {status || "Pending"}
    </span>
  );
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [counts, setCounts] = useState({ all: 0, paid: 0, pending: 0, failed: 0, cancelled: 0 });
  const [overallVolume, setOverallVolume] = useState(0);
  const [summary, setSummary] = useState({ volume: 0, commission: 0, sellerNet: 0 });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [gateway, setGateway] = useState("all");
  const [selectedTx, setSelectedTx] = useState(null);

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const qs = new URLSearchParams({
        search: search.trim(),
        status,
        gateway,
      }).toString();
      const r = await apiFetch(`/api/orders/admin/payments?${qs}`, { cache: "no-store" });
      setPayments(r.data || []);
      setCounts(r.counts || { all: 0, paid: 0, pending: 0, failed: 0, cancelled: 0 });
      setOverallVolume(r.overallVolume || 0);
      setSummary(r.filteredSummary || { volume: 0, commission: 0, sellerNet: 0 });
      setError("");
    } catch (err) {
      const msg = err.message || "Failed to load transactions.";
      setError(msg);
      if (!silent) toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      load(true);
    }, 180);
    return () => clearTimeout(timer);
  }, [search, status, gateway]);

  useEffect(() => {
    if (!selectedTx) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedTx(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTx]);

  const copyValue = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Copied!");
      setTimeout(() => setCopiedKey((prev) => (prev === key ? "" : prev)), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  };

  const handleDownloadInvoice = async (tx) => {
    if (!tx.orderId) return toast.error("Linked order not found for this payment.");
    const key = `inv-${tx._id}`;
    setBusyKey(key);
    try {
      await downloadFromApi(
        `/api/orders/${tx.orderId}/invoice?scope=admin`,
        `invoice-${tx.orderNumber}-admin.html`
      );
      toast.success("Admin invoice downloaded!");
    } catch (err) {
      toast.error(err.message || "Invoice download failed.");
    } finally {
      setBusyKey("");
    }
  };

  const handlePrintInvoice = (tx) => {
    if (!tx.orderId) return toast.error("Linked order not found for this payment.");
    window.open(
      `${API_URL}/api/orders/${tx.orderId}/invoice?scope=admin&mode=view`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const hasFilters = Boolean(search.trim()) || status !== "all" || gateway !== "all";

  return (
    <DashboardShell role="admin" title="Transactions & Payment Audit Log">
      {/* Header Subtitle & Refresh */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Track who paid whom, for which product, platform 10% fee, seller 90% payout, and printable audit invoices.
        </p>
        <button
          type="button"
          onClick={() => load(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => load(false)}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => setStatus("all")}
          className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 dark:bg-slate-900 ${
            status === "all" ? "border-indigo-500 ring-1 ring-indigo-500/30" : "border-slate-200 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Transactions</p>
            <Receipt className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{counts.all}</p>
          <p className="mt-1 text-xs text-slate-400">
            {counts.paid} paid • {counts.pending} pending
          </p>
        </button>

        <button
          type="button"
          onClick={() => setStatus("paid")}
          className={`rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 dark:bg-slate-900 ${
            status === "paid" ? "border-emerald-500 ring-1 ring-emerald-500/30" : "border-slate-200 dark:border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Verified Gross Volume</p>
            <CreditCard className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {fmt(hasFilters ? summary.volume : overallVolume)}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {hasFilters ? "Filtered total" : "All verified paid orders"}
          </p>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Platform Commission (10%)</p>
            <Percent className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-violet-600 dark:text-violet-400">
            {fmt(summary.commission)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Kept by PixelMart</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Seller Net Share (90%)</p>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            {fmt(summary.sellerNet)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Payable to creators</p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Tx ID, Order ID, buyer, seller, or product..."
            className="w-full rounded-xl border border-slate-200 bg-transparent py-2 pl-9 pr-8 text-xs outline-none focus:border-indigo-500 dark:border-slate-700"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={gateway}
          onChange={(e) => setGateway(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Gateways</option>
          <option value="stripe">Stripe</option>
          <option value="demo-verified">Demo Verified</option>
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setStatus("all");
              setGateway("all");
            }}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Reset
          </button>
        )}
      </div>

      {/* Transactions Table */}
      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <h2 className="mb-4 inline-flex items-center gap-2 text-base font-bold">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          All Platform Transactions ({payments.length})
        </h2>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/60" />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
            <Inbox className="h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              No transactions matched your filter
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Verified Stripe and demo checkouts will appear here automatically.
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-3 pr-4">Tx ID / Order</th>
                <th className="py-3 pr-4">From (Buyer) → To (Seller)</th>
                <th className="py-3 pr-4">For What (Reason)</th>
                <th className="whitespace-nowrap py-3 pr-4">Gateway</th>
                <th className="whitespace-nowrap py-3 pr-4 text-right">Amount</th>
                <th className="whitespace-nowrap py-3 pr-4 text-right">Split (10% / 90%)</th>
                <th className="whitespace-nowrap py-3 pr-4">Status / Date</th>
                <th className="whitespace-nowrap py-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((tx) => {
                const sellers = tx.sellerBreakdown || [];
                const dlKey = `inv-${tx._id}`;

                return (
                  <tr
                    key={tx._id}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-800/80"
                  >
                    {/* Tx ID / Order */}
                    <td className="py-4 pr-4 align-top">
                      <button
                        type="button"
                        onClick={() => copyValue(tx.transactionId, `tx-${tx._id}`)}
                        title="Copy Transaction ID"
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-slate-800 transition hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
                      >
                        <span className="max-w-[170px] truncate">{tx.transactionId}</span>
                        {copiedKey === `tx-${tx._id}` ? (
                          <Check className="h-3 w-3 shrink-0 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3 shrink-0 opacity-60" />
                        )}
                      </button>
                      <p className="mt-0.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                        {tx.orderNumber}
                      </p>
                    </td>

                    {/* Who Paid -> Whom */}
                    <td className="py-4 pr-4 align-top">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-bold text-slate-900 dark:text-white">{tx.buyerName}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {sellers.length > 0
                            ? sellers.map((s) => s.sellerName).join(", ")
                            : "Platform"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyValue(tx.buyerEmail, `em-${tx._id}`)}
                        className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        <span>{tx.buyerEmail || "—"}</span>
                        {tx.buyerEmail &&
                          (copiedKey === `em-${tx._id}` ? (
                            <Check className="h-2.5 w-2.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-2.5 w-2.5 opacity-50" />
                          ))}
                      </button>
                    </td>

                    {/* Why (Products + Coupon) */}
                    <td className="max-w-[230px] py-4 pr-4 align-top">
                      {tx.items.length > 0 ? (
                        <div className="space-y-0.5">
                          <p className="line-clamp-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                            {tx.items.map((i) => i.title).join(", ")}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {tx.items.length} item{tx.items.length !== 1 ? "s" : ""}
                            {tx.couponCode ? ` • Coupon: ${tx.couponCode}` : ""}
                            {tx.discountAmount > 0 ? ` (-${fmt(tx.discountAmount)})` : ""}
                          </p>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400">Order record unavailable</span>
                      )}
                    </td>

                    {/* Gateway */}
                    <td className="whitespace-nowrap py-4 pr-4 align-top">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          tx.gateway === "stripe"
                            ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {tx.gateway === "stripe" ? "Stripe" : "Demo"}
                      </span>
                      <p className="mt-1 text-[10px] uppercase text-slate-400">{tx.currency}</p>
                    </td>

                    {/* Amount */}
                    <td className="whitespace-nowrap py-4 pr-4 text-right align-top font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {fmt(tx.amount)}
                    </td>

                    {/* Split */}
                    <td className="whitespace-nowrap py-4 pr-4 text-right align-top text-[11px] tabular-nums">
                      <p className="font-semibold text-violet-600 dark:text-violet-400">
                        Fee: {fmt(tx.totalCommission)}
                      </p>
                      <p className="font-bold text-emerald-600 dark:text-emerald-400">
                        Seller: {fmt(tx.totalSellerNet)}
                      </p>
                    </td>

                    {/* Status / Date */}
                    <td className="whitespace-nowrap py-4 pr-4 align-top">
                      <StatusBadge status={tx.status} />
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatDateShort(tx.validatedAt)}
                      </p>
                    </td>

                    {/* Invoice Actions */}
                    <td className="whitespace-nowrap py-4 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTx(tx)}
                          title="View Full Breakdown"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={!tx.orderId}
                          onClick={() => handlePrintInvoice(tx)}
                          title="Open / Print PDF Invoice"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          disabled={!tx.orderId || busyKey === dlKey}
                          onClick={() => handleDownloadInvoice(tx)}
                          title="Download Invoice"
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {busyKey === dlKey ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Invoice
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/70 text-xs font-bold dark:border-slate-700 dark:bg-slate-800/50">
                <td colSpan={4} className="px-2 py-3 text-slate-600 dark:text-slate-300">
                  Showing Total ({payments.length} transaction{payments.length !== 1 ? "s" : ""})
                </td>
                <td className="py-3 pr-4 text-right tabular-nums text-slate-900 dark:text-white">
                  {fmt(summary.volume)}
                </td>
                <td className="py-3 pr-4 text-right tabular-nums">
                  <span className="text-violet-600 dark:text-violet-400">
                    Fee: {fmt(summary.commission)}
                  </span>
                  <span className="mx-1 text-slate-400">/</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {fmt(summary.sellerNet)}
                  </span>
                </td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Full Transaction Breakdown & Audit Modal */}
      {selectedTx && (
        <div
          onClick={() => setSelectedTx(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Transaction Audit & Money Flow
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold">{selectedTx.orderNumber}</h3>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                  Tx ID: {selectedTx.transactionId}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Who Paid -> Whom Visual Summary */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-slate-500">
                  <Users className="h-3.5 w-3.5 text-indigo-500" /> Paid By (Buyer)
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                  {selectedTx.buyerName}
                </p>
                <p className="truncate text-[11px] text-slate-500">{selectedTx.buyerEmail}</p>
              </div>

              <div className="rounded-2xl bg-violet-50/70 p-3.5 dark:bg-violet-950/30">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-violet-600 dark:text-violet-300">
                  <Percent className="h-3.5 w-3.5" /> PixelMart Fee (10%)
                </p>
                <p className="mt-1 text-lg font-extrabold tabular-nums text-violet-700 dark:text-violet-300">
                  {fmt(selectedTx.totalCommission)}
                </p>
                <p className="text-[11px] text-slate-500">Platform commission</p>
              </div>

              <div className="rounded-2xl bg-emerald-50/70 p-3.5 dark:bg-emerald-950/30">
                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                  <Store className="h-3.5 w-3.5" /> To Seller(s) (90%)
                </p>
                <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {fmt(selectedTx.totalSellerNet)}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {selectedTx.sellerBreakdown?.map((s) => s.sellerName).join(", ") || "—"}
                </p>
              </div>
            </div>

            {/* Gateway Audit Details */}
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-slate-500">Gateway</p>
                <p className="mt-0.5 font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {selectedTx.gateway}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-slate-500">Status</p>
                <p className="mt-0.5 font-bold uppercase">{selectedTx.status}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-slate-500">Validated At</p>
                <p className="mt-0.5 font-bold">{formatDateTime(selectedTx.validatedAt)}</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <p className="text-slate-500">Currency</p>
                <p className="mt-0.5 font-bold uppercase">
                  {selectedTx.currency}
                  {selectedTx.gatewayChargeAmount !== null && selectedTx.currency === "usd"
                    ? ` ($${selectedTx.gatewayChargeAmount})`
                    : ""}
                </p>
              </div>
            </div>

            {/* Line Items: Why Paid */}
            <div className="mt-5">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                Products Purchased (Reason for Payment)
              </h4>
              <div className="space-y-2">
                {selectedTx.items.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-400 dark:border-slate-700">
                    No line-item breakdown available for this payment.
                  </p>
                ) : (
                  selectedTx.items.map((item, idx) => (
                    <div
                      key={`${item.productId}-${idx}`}
                      className="flex flex-col justify-between gap-2 rounded-xl border border-slate-200 p-3.5 text-xs dark:border-slate-800 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-slate-500">
                          Seller: <span className="font-semibold text-indigo-600 dark:text-indigo-400">{item.sellerName}</span> • Qty: {item.quantity} • {item.fileType} v{item.version}
                        </p>
                      </div>
                      <div className="shrink-0 text-left tabular-nums sm:text-right">
                        <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {fmt(item.grossSale)}
                        </p>
                        <p className="text-[11px]">
                          <span className="text-violet-600 dark:text-violet-400">
                            Fee -{fmt(item.commission)}
                          </span>{" "}
                          •{" "}
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            Net {fmt(item.netEarnings)}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Seller Payout Summary */}
            {selectedTx.sellerBreakdown.length > 1 && (
              <div className="mt-5">
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Grouped Payout by Seller
                </h4>
                <div className="space-y-1.5 rounded-2xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                  {selectedTx.sellerBreakdown.map((s) => (
                    <div
                      key={s.sellerId || s.sellerName}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {s.sellerName}{" "}
                        <span className="font-normal text-slate-400">
                          ({s.products.length} item{s.products.length !== 1 ? "s" : ""})
                        </span>
                      </span>
                      <span className="tabular-nums">
                        Gross {fmt(s.grossTotal)} •{" "}
                        <span className="text-violet-600 dark:text-violet-400">
                          Fee {fmt(s.commissionTotal)}
                        </span>{" "}
                        •{" "}
                        <span className="font-bold text-emerald-600 dark:text-emerald-400">
                          Net {fmt(s.netTotal)}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Totals */}
            <div className="mt-5 space-y-1.5 rounded-2xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60">
              <div className="flex justify-between">
                <span className="text-slate-500">Original Subtotal</span>
                <span className="tabular-nums">{fmt(selectedTx.subtotal)}</span>
              </div>
              {selectedTx.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>
                    Discount{selectedTx.couponCode ? ` (${selectedTx.couponCode})` : ""}
                  </span>
                  <span className="tabular-nums">-{fmt(selectedTx.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold dark:border-slate-700">
                <span>Total Buyer Paid</span>
                <span className="tabular-nums">{fmt(selectedTx.amount)}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={!selectedTx.orderId}
                onClick={() => handlePrintInvoice(selectedTx)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" /> Open / Print PDF
              </button>
              <button
                type="button"
                disabled={!selectedTx.orderId || busyKey === `inv-${selectedTx._id}`}
                onClick={() => handleDownloadInvoice(selectedTx)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <FileText className="h-3.5 w-3.5" /> Download Audit Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

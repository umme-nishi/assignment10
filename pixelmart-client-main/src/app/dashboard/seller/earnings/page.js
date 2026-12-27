"use client";
import { useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import {
  AlertCircle,
  Check,
  Copy,
  DollarSign,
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
  Users,
  Wallet,
  X,
} from "lucide-react";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/+$/, "");

const fmt = (value) => formatTk(Number(Number(value || 0).toFixed(2)));

const getGateway = (sale) => {
  if (sale?.paymentGateway) return sale.paymentGateway;
  return /^pi_|^cs_/.test(String(sale?.transactionId || "")) ? "stripe" : "demo-verified";
};

const formatDateTime = (raw) => {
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

export default function SellerEarningsPage() {
  const [stats, setStats] = useState(null);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [gatewayFilter, setGatewayFilter] = useState("all");
  const [selectedSale, setSelectedSale] = useState(null);

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const [statsRes, salesRes] = await Promise.all([
        apiFetch("/api/analytics/seller", { cache: "no-store" }),
        apiFetch("/api/orders/seller/sales", { cache: "no-store" }),
      ]);
      setStats(statsRes.data || null);
      setSales(salesRes.data || []);
      setError("");
    } catch (err) {
      const msg = err.message || "Failed to load earnings data.";
      setError(msg);
      if (!silent) toast.error(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load(true);
  }, []);

  useEffect(() => {
    if (!selectedSale) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedSale(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedSale]);

  const productOptions = useMemo(() => {
    const names = sales.map((s) => s.productTitle).filter(Boolean);
    return [...new Set(names)];
  }, [sales]);

  const uniqueBuyers = useMemo(() => {
    return new Set(
      sales
        .map((s) => String(s.buyerEmail || s.buyerName || "").trim().toLowerCase())
        .filter(Boolean)
    ).size;
  }, [sales]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales.filter((s) => {
      if (productFilter !== "all" && s.productTitle !== productFilter) return false;
      if (gatewayFilter !== "all" && getGateway(s) !== gatewayFilter) return false;
      if (!q) return true;
      const hay = `${s.buyerName || ""} ${s.buyerEmail || ""} ${s.productTitle || ""} ${s.orderNumber || ""} ${s.transactionId || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [sales, search, productFilter, gatewayFilter]);

  const filteredTotals = useMemo(
    () =>
      filtered.reduce(
        (acc, s) => ({
          gross: acc.gross + Number(s.grossSale || 0),
          commission: acc.commission + Number(s.commission || 0),
          net: acc.net + Number(s.netEarnings || 0),
        }),
        { gross: 0, commission: 0, net: 0 }
      ),
    [filtered]
  );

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

  const handleDownloadInvoice = async (sale) => {
    const key = `inv-${sale.orderId}-${sale.productId || ""}`;
    setBusyKey(key);
    try {
      await downloadFromApi(
        `/api/orders/${sale.orderId}/invoice?scope=seller`,
        `invoice-${sale.orderNumber}-seller.html`
      );
      toast.success("Invoice downloaded!");
    } catch (err) {
      toast.error(err.message || "Invoice download failed.");
    } finally {
      setBusyKey("");
    }
  };

  const handlePrintInvoice = (sale) => {
    window.open(
      `${API_URL}/api/orders/${sale.orderId}/invoice?scope=seller&mode=view`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const hasFilters = Boolean(search.trim()) || productFilter !== "all" || gatewayFilter !== "all";

  return (
    <DashboardShell role="seller" title="Earnings & Commission Breakdown">
      {/* Header Subtitle & Refresh */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          See who paid how much for your products, the 10% platform fee, and printable invoices.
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
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Gross Sales</p>
            <DollarSign className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{fmt(stats?.sales?.grossSales ?? 0)}</p>
          <p className="mt-1 text-xs text-slate-400">{sales.length} paid line item{sales.length !== 1 ? "s" : ""}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Platform Commission (10%)</p>
            <Percent className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-rose-500">
            {fmt(stats?.sales?.commission ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Calculated server-side</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Estimated Net Earnings (90%)</p>
            <Wallet className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
            {fmt(stats?.sales?.netEarnings ?? 0)}
          </p>
          <p className="mt-1 text-xs text-slate-400">Your creator share</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Paying Buyers</p>
            <Users className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums">{uniqueBuyers}</p>
          <p className="mt-1 text-xs text-slate-400">Unique verified customers</p>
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
            placeholder="Search buyer name, email, product, order or Tx ID..."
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
          value={productFilter}
          onChange={(e) => setProductFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Products</option>
          {productOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={gatewayFilter}
          onChange={(e) => setGatewayFilter(e.target.value)}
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
              setProductFilter("all");
              setGatewayFilter("all");
            }}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            Reset
          </button>
        )}
      </div>

      {/* Buyer Payment & Invoice Table */}
      <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 text-base font-bold">
            <Receipt className="h-4 w-4 text-indigo-500" />
            Buyer Payment & Earnings History ({filtered.length})
          </h2>
        </div>

        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/60" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
            <Inbox className="h-8 w-8 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              {hasFilters ? "No payments match your filter" : "No verified payments yet"}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {hasFilters
                ? "Try clearing your search or selecting another product."
                : "Once buyers purchase your approved products, their payment details and invoices appear here."}
            </p>
          </div>
        ) : (
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-3 pr-4">Buyer</th>
                <th className="py-3 pr-4">Order / Tx ID</th>
                <th className="py-3 pr-4">Product</th>
                <th className="whitespace-nowrap py-3 pr-4">Date</th>
                <th className="whitespace-nowrap py-3 pr-4 text-right">Paid (Gross)</th>
                <th className="whitespace-nowrap py-3 pr-4 text-right">Fee (10%)</th>
                <th className="whitespace-nowrap py-3 pr-4 text-right">Net (90%)</th>
                <th className="whitespace-nowrap py-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s, idx) => {
                const gateway = getGateway(s);
                const dlKey = `inv-${s.orderId}-${s.productId || ""}`;
                const rowKey = `${s.orderId}-${s.productId || idx}-${idx}`;

                return (
                  <tr
                    key={rowKey}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-800/80"
                  >
                    <td className="py-4 pr-4 align-top">
                      <p className="font-bold text-slate-900 dark:text-white">{s.buyerName || "Buyer"}</p>
                      <button
                        type="button"
                        onClick={() => copyValue(s.buyerEmail, `em-${rowKey}`)}
                        className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500 transition hover:text-indigo-600 dark:hover:text-indigo-400"
                        title="Copy buyer email"
                      >
                        <span>{s.buyerEmail || "—"}</span>
                        {s.buyerEmail &&
                          (copiedKey === `em-${rowKey}` ? (
                            <Check className="h-3 w-3 text-emerald-500" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-60" />
                          ))}
                      </button>
                    </td>

                    <td className="py-4 pr-4 align-top">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{s.orderNumber}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-500">
                          {s.transactionId || "Verified"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            gateway === "stripe"
                              ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {gateway === "stripe" ? "Stripe" : "Demo"}
                        </span>
                      </div>
                    </td>

                    <td className="max-w-xs py-4 pr-4 align-top">
                      <p className="font-medium text-slate-800 dark:text-slate-200">{s.productTitle}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Qty: {s.quantity || 1} • {s.fileType || "ZIP"} • v{s.version || "1.0.0"}
                      </p>
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 align-top text-xs text-slate-500">
                      {formatDateTime(s.paidAt || s.createdAt)}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 text-right align-top font-bold tabular-nums text-slate-900 dark:text-white">
                      {fmt(s.grossSale)}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 text-right align-top font-semibold tabular-nums text-rose-500">
                      -{fmt(s.commission)}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 text-right align-top font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400">
                      {fmt(s.netEarnings)}
                    </td>

                    <td className="whitespace-nowrap py-4 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedSale(s)}
                          title="View Details"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePrintInvoice(s)}
                          title="Open / Print PDF Invoice"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          PDF
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === dlKey}
                          onClick={() => handleDownloadInvoice(s)}
                          title="Download Invoice"
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-60"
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
                  Showing Total ({filtered.length} payment{filtered.length !== 1 ? "s" : ""})
                </td>
                <td className="py-3 pr-4 text-right tabular-nums text-slate-900 dark:text-white">
                  {fmt(filteredTotals.gross)}
                </td>
                <td className="py-3 pr-4 text-right tabular-nums text-rose-500">
                  -{fmt(filteredTotals.commission)}
                </td>
                <td className="py-3 pr-4 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                  {fmt(filteredTotals.net)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        )}
      </div>

      {/* Payment & Invoice Details Modal */}
      {selectedSale && (
        <div
          onClick={() => setSelectedSale(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Payment & Invoice Details
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold">{selectedSale.orderNumber}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSale(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <p className="text-xs font-semibold uppercase text-slate-500">Paid By (Buyer)</p>
                <p className="mt-1 font-bold text-slate-900 dark:text-white">
                  {selectedSale.buyerName || "Buyer"}
                </p>
                <p className="text-xs text-slate-500">{selectedSale.buyerEmail || "—"}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-slate-500">Product</p>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {selectedSale.productTitle}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-slate-500">Payment Date</p>
                  <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
                    {formatDateTime(selectedSale.paidAt || selectedSale.createdAt)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-slate-500">Gateway</p>
                  <p className="mt-0.5 font-bold uppercase text-indigo-600 dark:text-indigo-400">
                    {getGateway(selectedSale)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <p className="text-slate-500">Transaction ID</p>
                  <button
                    type="button"
                    onClick={() => copyValue(selectedSale.transactionId, "modal-tx")}
                    className="mt-0.5 flex max-w-full items-center gap-1 font-mono text-[11px] font-semibold text-slate-800 hover:text-indigo-600 dark:text-slate-200"
                  >
                    <span className="truncate">{selectedSale.transactionId || "Verified"}</span>
                    {selectedSale.transactionId &&
                      (copiedKey === "modal-tx" ? (
                        <Check className="h-3 w-3 shrink-0 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3 shrink-0 opacity-60" />
                      ))}
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-500">Gross Sale (Buyer Paid)</span>
                  <span className="font-bold tabular-nums">{fmt(selectedSale.grossSale)}</span>
                </div>
                <div className="flex justify-between text-rose-500">
                  <span>Platform Commission (10%)</span>
                  <span className="font-semibold tabular-nums">-{fmt(selectedSale.commission)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-extrabold text-emerald-600 dark:border-slate-800 dark:text-emerald-400">
                  <span>Your Net Earnings (90%)</span>
                  <span className="tabular-nums">{fmt(selectedSale.netEarnings)}</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handlePrintInvoice(selectedSale)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Printer className="h-3.5 w-3.5" /> Open / Print PDF
              </button>
              <button
                type="button"
                disabled={busyKey === `inv-${selectedSale.orderId}-${selectedSale.productId || ""}`}
                onClick={() => handleDownloadInvoice(selectedSale)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                <FileText className="h-3.5 w-3.5" /> Download Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

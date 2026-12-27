"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import {
  Download,
  FileText,
  Eye,
  KeyRound,
  Bell,
  MessageSquare,
  Send,
  Loader2,
  X,
  Printer,
  Copy,
  Check,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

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

export default function BuyerPurchasesPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [chatOrder, setChatOrder] = useState(null);
  const [msgText, setMsgText] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const load = () => {
    apiFetch("/api/orders/buyer/mine", { cache: "no-store" })
      .then((r) => setOrders(r.data || []))
      .catch((err) => toast.error(err.message || "Failed to load purchases."))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const copyLicense = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("License key copied!");
      setTimeout(() => setCopiedKey((prev) => (prev === key ? "" : prev)), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  };

  const handleDownloadItem = async (order, item) => {
    if (!item?.productId) return toast.error("Missing product ID.");
    const key = `dl-${order._id}-${item.productId}`;
    setBusyKey(key);
    try {
      const slug =
        String(item.title || "asset")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "asset";
      await downloadFromApi(
        `/api/orders/${order._id}/download/${item.productId}`,
        `${slug}-${order.orderNumber}-license.txt`
      );
      toast.success(`Downloaded ${item.title}`);
    } catch (err) {
      toast.error(err.message || "Download failed.");
    } finally {
      setBusyKey("");
    }
  };

  const handleDownloadInvoice = async (order) => {
    const key = `inv-${order._id}`;
    setBusyKey(key);
    try {
      await downloadFromApi(
        `/api/orders/${order._id}/invoice`,
        `invoice-${order.orderNumber}.html`
      );
      toast.success("Invoice downloaded!");
    } catch (err) {
      toast.error(err.message || "Invoice download failed.");
    } finally {
      setBusyKey("");
    }
  };

  const handleOpenPrintableInvoice = (order) => {
    window.open(
      `${API_URL}/api/orders/${order._id}/invoice?mode=view`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() || !chatOrder) return;
    try {
      const res = await apiFetch(`/api/orders/${chatOrder._id}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: msgText }),
      });
      setMsgText("");
      setChatOrder((prev) => ({ ...prev, messages: [...(prev.messages || []), res.data] }));
      setOrders((prev) =>
        prev.map((o) =>
          o._id === chatOrder._id ? { ...o, messages: [...(o.messages || []), res.data] } : o
        )
      );
      toast.success("Message sent!");
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="buyer" title="My Purchases">
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6">
        {loading ? (
          <div className="space-y-3 py-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-200/70 dark:bg-slate-800/60" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            You have not purchased any digital products yet.
          </p>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-3 pr-4">Order / Tx ID</th>
                <th className="py-3 pr-4">Products</th>
                <th className="whitespace-nowrap py-3 pr-4">Total</th>
                <th className="whitespace-nowrap py-3 pr-4">Payment</th>
                <th className="whitespace-nowrap py-3 pr-4">Order Status</th>
                <th className="whitespace-nowrap py-3 pr-4">Date</th>
                <th className="whitespace-nowrap py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const items = o.items || [];
                const isPaid = o.paymentStatus === "paid";
                const singleItem = items.length === 1 ? items[0] : null;
                const dlKey = singleItem ? `dl-${o._id}-${singleItem.productId}` : "";
                const hasUpdate = items.some((i) => (i.updateNotes || []).length > 0);

                return (
                  <tr
                    key={o._id}
                    className="border-b border-slate-100 last:border-0 dark:border-slate-800/80"
                  >
                    <td className="py-4 pr-4 align-top">
                      <p className="font-bold text-slate-900 dark:text-white">{o.orderNumber}</p>
                      <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                        {o.transactionId || "Pending verification"}
                      </p>
                    </td>

                    <td className="max-w-xs py-4 pr-4 align-top">
                      <p className="text-sm text-slate-700 dark:text-slate-200">
                        {items.map((i) => i.title).join(", ")}
                      </p>
                      {hasUpdate && (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          <Bell className="h-3 w-3" /> Update available
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 align-top font-bold tabular-nums">
                      {formatTk(o.totalAmount)}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 align-top">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isPaid
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 align-top text-sm capitalize text-slate-600 dark:text-slate-300">
                      {o.orderStatus || "processing"}
                    </td>

                    <td className="whitespace-nowrap py-4 pr-4 align-top text-xs text-slate-500">
                      {o.createdAt ? new Date(o.createdAt).toLocaleDateString() : "—"}
                    </td>

                    <td className="whitespace-nowrap py-4 text-right align-top">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {isPaid && (
                          <button
                            type="button"
                            disabled={Boolean(singleItem && busyKey === dlKey)}
                            onClick={() =>
                              singleItem ? handleDownloadItem(o, singleItem) : setSelectedOrder(o)
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-900 shadow-sm ring-1 ring-slate-200 transition hover:bg-indigo-50 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:ring-0"
                          >
                            {singleItem && busyKey === dlKey ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            {singleItem ? "Download" : `Files (${items.length})`}
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={busyKey === `inv-${o._id}`}
                          onClick={() => handleDownloadInvoice(o)}
                          title="Download Invoice"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          {busyKey === `inv-${o._id}` ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <FileText className="h-3.5 w-3.5" />
                          )}
                          Invoice
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          title="Order Details & Licenses"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setChatOrder(o)}
                          title="Seller / Support Chat"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          <span>{o.messages?.length || 0}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Details, Licenses & Multi-File Downloads Modal */}
      {selectedOrder && (
        <div
          onClick={() => setSelectedOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-extrabold">{selectedOrder.orderNumber}</h3>
                <p className="mt-0.5 font-mono text-xs text-slate-500">
                  Tx ID: {selectedOrder.transactionId || "N/A"} • Gateway:{" "}
                  {selectedOrder.paymentGateway || "stripe"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {(selectedOrder.items || []).map((item, idx) => {
                const key = `dl-${selectedOrder._id}-${item.productId}`;
                const licKey = `${selectedOrder._id}-${idx}`;
                const latestNote = item.updateNotes?.[item.updateNotes.length - 1];

                return (
                  <div
                    key={licKey}
                    className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 dark:text-white">
                          {item.title}{" "}
                          <span className="text-xs font-normal text-indigo-600 dark:text-indigo-400">
                            v{item.latestVersion || item.version || "1.0.0"}
                          </span>
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                          <KeyRound className="h-3.5 w-3.5 text-indigo-500" />
                          <span>{item.licenseKey || "PM-VERIFIED"}</span>
                          <button
                            type="button"
                            onClick={() => copyLicense(item.licenseKey || "PM-VERIFIED", licKey)}
                            className="inline-flex items-center text-slate-400 hover:text-indigo-600"
                            title="Copy license key"
                          >
                            {copiedKey === licKey ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </p>
                        {latestNote && (
                          <p className="mt-2 inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                            <Bell className="h-3.5 w-3.5" /> v{latestNote.version}: {latestNote.note}
                          </p>
                        )}
                      </div>

                      {selectedOrder.paymentStatus === "paid" && (
                        <button
                          type="button"
                          disabled={busyKey === key}
                          onClick={() => handleDownloadItem(selectedOrder, item)}
                          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                        >
                          {busyKey === key ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          Download ({item.fileType || "FILE"})
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-sm font-extrabold">
                Total Paid:{" "}
                <span className="text-emerald-600 dark:text-emerald-400">
                  {formatTk(selectedOrder.totalAmount)}
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPrintableInvoice(selectedOrder)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  <Printer className="h-3.5 w-3.5" /> Open / Print PDF
                </button>
                <button
                  type="button"
                  disabled={busyKey === `inv-${selectedOrder._id}`}
                  onClick={() => handleDownloadInvoice(selectedOrder)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <FileText className="h-3.5 w-3.5" /> Download Invoice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Communication Modal */}
      {chatOrder && (
        <div
          onClick={() => setChatOrder(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <h3 className="font-bold">Order Support Chat — {chatOrder.orderNumber}</h3>
              <button
                type="button"
                onClick={() => setChatOrder(null)}
                className="text-xs font-semibold text-slate-500"
              >
                Close
              </button>
            </div>
            <div className="my-4 max-h-64 space-y-2.5 overflow-y-auto">
              {(chatOrder.messages || []).length === 0 ? (
                <p className="text-center text-xs text-slate-400">
                  No messages yet. Ask the seller or admin anything!
                </p>
              ) : (
                chatOrder.messages.map((m, i) => (
                  <div key={i} className="rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
                    <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {m.senderName} ({m.senderRole})
                    </p>
                    <p className="mt-1">{m.text}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={sendMessage} className="flex gap-2">
              <input
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

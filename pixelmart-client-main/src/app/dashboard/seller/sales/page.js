"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { formatTk } from "@/lib/format";
import { toast } from "sonner";
import { MessageSquare, Send } from "lucide-react";

export default function SellerSalesPage() {
  const [sales, setSales] = useState([]);
  const [activeSale, setActiveSale] = useState(null);
  const [reply, setReply] = useState("");

  const load = () => {
    apiFetch("/api/orders/seller/sales").then((r) => setSales(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const sendReply = async (e) => {
    e.preventDefault();
    if (!reply.trim() || !activeSale) return;
    try {
      const res = await apiFetch(`/api/orders/${activeSale.orderId}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: reply }),
      });
      setReply("");
      setActiveSale((prev) => ({ ...prev, messages: [...(prev.messages || []), res.data] }));
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <DashboardShell role="seller" title="Sales & Buyer Communication">
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b text-xs uppercase text-slate-500 dark:border-slate-800">
            <tr><th className="py-3">Order ID</th><th>Product</th><th>Gross</th><th>Commission (10%)</th><th>Net (90%)</th><th>Chat</th></tr>
          </thead>
          <tbody>
            {sales.map((s, idx) => (
              <tr key={idx} className="border-b last:border-0 dark:border-slate-800">
                <td className="py-3 font-medium">{s.orderNumber}</td>
                <td>{s.productTitle}</td>
                <td>{formatTk(s.grossSale)}</td>
                <td className="text-rose-500">-{formatTk(s.commission)}</td>
                <td className="font-bold text-emerald-600">{formatTk(s.netEarnings)}</td>
                <td>
                  <button onClick={() => setActiveSale(s)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <MessageSquare className="h-3.5 w-3.5" /> ({s.messages?.length || 0})
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activeSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl border bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex justify-between border-b pb-3 dark:border-slate-800">
              <h3 className="font-bold">Buyer Chat — {activeSale.orderNumber}</h3>
              <button onClick={() => setActiveSale(null)} className="text-xs text-slate-500">Close</button>
            </div>
            <div className="my-4 max-h-60 space-y-2 overflow-y-auto">
              {(activeSale.messages || []).map((m, i) => (
                <div key={i} className="rounded-xl bg-slate-100 p-3 text-sm dark:bg-slate-800">
                  <p className="text-xs font-bold text-indigo-600">{m.senderName} ({m.senderRole})</p>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendReply} className="flex gap-2">
              <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply to buyer..." className="flex-1 rounded-xl border bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
              <button className="rounded-xl bg-indigo-600 px-4 py-2 text-white"><Send className="h-4 w-4" /></button>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

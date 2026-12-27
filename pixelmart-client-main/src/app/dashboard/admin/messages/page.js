"use client";
import { useEffect, useMemo, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import {
  Mail,
  Phone,
  Search,
  RefreshCw,
  Trash2,
  CheckCircle2,
  Clock,
  Reply,
  Copy,
  Check,
  AlertCircle,
  Inbox,
  Loader2,
  X,
  FileText,
  ExternalLink,
  Eye,
} from "lucide-react";

function formatDateTime(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusBadge({ status }) {
  if (status === "replied") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
        <CheckCircle2 className="h-3 w-3" /> Replied
      </span>
    );
  }
  if (status === "read") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800">
        <Eye className="h-3 w-3" /> Read
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
      <Clock className="h-3 w-3" /> Unread
    </span>
  );
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  const [statusFilter, setStatusFilter] = useState("all"); // all | unread | read | replied
  const [search, setSearch] = useState("");
  const [noteModal, setNoteModal] = useState(null); // { id, subject, adminNote }
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name, subject }

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const r = await apiFetch("/api/contact/admin/all", { cache: "no-store" });
      setMessages(r.data || []);
      setError("");
    } catch (err) {
      const msg = err.message || "Failed to load contact messages.";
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

  const counts = useMemo(
    () => ({
      all: messages.length,
      unread: messages.filter((m) => m.status === "unread").length,
      read: messages.filter((m) => m.status === "read").length,
      replied: messages.filter((m) => m.status === "replied").length,
    }),
    [messages]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rank = { unread: 0, read: 1, replied: 2 };
    return messages
      .filter((m) => {
        if (statusFilter !== "all" && m.status !== statusFilter) return false;
        if (!q) return true;
        const hay = `${m.id || ""} ${m.name || ""} ${m.email || ""} ${m.phone || ""} ${m.subject || ""} ${m.message || ""}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        const diff = (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
        if (diff !== 0) return diff;
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [messages, statusFilter, search]);

  const copyText = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      toast.success("Copied!");
      setTimeout(() => setCopiedKey((prev) => (prev === key ? "" : prev)), 1500);
    } catch {
      toast.error("Could not copy.");
    }
  };

  const updateMessage = async (id, payload, successText) => {
    setBusyId(id);
    try {
      await apiFetch(`/api/contact/admin/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === id
            ? {
                ...m,
                ...(payload.status !== undefined ? { status: payload.status } : {}),
                ...(payload.adminNote !== undefined ? { adminNote: payload.adminNote } : {}),
                updatedAt: new Date().toISOString(),
              }
            : m
        )
      );
      toast.success(successText || "Message updated.");
    } catch (err) {
      toast.error(err.message || "Update failed.");
    } finally {
      setBusyId("");
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteModal) return;
    await updateMessage(
      noteModal.id,
      { adminNote: noteModal.adminNote, status: noteModal.markReplied ? "replied" : undefined },
      noteModal.markReplied ? "Note saved & marked as Replied." : "Admin note saved."
    );
    setNoteModal(null);
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await apiFetch(`/api/contact/admin/${encodeURIComponent(deleteTarget.id)}`, {
        method: "DELETE",
      });
      setMessages((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      toast.success("Message deleted.");
    } catch (err) {
      toast.error(err.message || "Delete failed.");
    } finally {
      setBusyId("");
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardShell role="admin" title="Contact Messages Inbox">
      {/* Subtitle & Refresh */}
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Messages submitted from the public Contact Us page appear here (unread first).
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

      {/* KPI Cards */}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { id: "all", label: "Total Messages", value: counts.all, color: "text-slate-900 dark:text-white" },
          { id: "unread", label: "Unread", value: counts.unread, color: "text-amber-600 dark:text-amber-400" },
          { id: "read", label: "Read", value: counts.read, color: "text-indigo-600 dark:text-indigo-400" },
          { id: "replied", label: "Replied", value: counts.replied, color: "text-emerald-600 dark:text-emerald-400" },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => setStatusFilter(card.id)}
            className={`rounded-2xl border bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 dark:bg-slate-900 ${
              statusFilter === card.id
                ? "border-indigo-500 ring-1 ring-indigo-500/40"
                : "border-slate-200 dark:border-slate-800"
            }`}
          >
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">{card.label}</p>
            <p className={`mt-1 text-2xl font-extrabold tabular-nums ${card.color}`}>{card.value}</p>
          </button>
        ))}
      </div>

      {/* Filter Pills + Search */}
      <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {["all", "unread", "read", "replied"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                statusFilter === st
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {st} ({counts[st]})
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name, email, message..."
            className="w-full rounded-xl border border-slate-200 bg-transparent py-2 pl-9 pr-8 text-xs outline-none focus:border-indigo-500 dark:border-slate-700"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Messages List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-700 dark:bg-slate-900">
          <Inbox className="h-9 w-9 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
            No contact messages found
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Submissions from `/contact` will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((m) => {
            const isBusy = busyId === m.id;
            return (
              <div
                key={m.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition dark:bg-slate-900 ${
                  m.status === "unread"
                    ? "border-amber-300/90 dark:border-amber-800/80"
                    : m.status === "replied"
                    ? "border-emerald-200 dark:border-emerald-900/70"
                    : "border-slate-200 dark:border-slate-800"
                }`}
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-start">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                        {m.id}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {m.subject}
                      </h3>
                      <StatusBadge status={m.status} />
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        {m.userRole || "guest"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">{m.name}</span>
                      <button
                        type="button"
                        onClick={() => copyText(m.email, `em-${m.id}`)}
                        className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        <Mail className="h-3.5 w-3.5" /> {m.email}
                        {copiedKey === `em-${m.id}` ? (
                          <Check className="h-3 w-3 text-emerald-500" />
                        ) : (
                          <Copy className="h-3 w-3 opacity-60" />
                        )}
                      </button>
                      {m.phone && (
                        <a
                          href={`tel:${m.phone.replace(/\s+/g, "")}`}
                          className="inline-flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400"
                        >
                          <Phone className="h-3.5 w-3.5" /> {m.phone}
                        </a>
                      )}
                      <span>{formatDateTime(m.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <a
                      href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject} (${m.id})`)}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                    >
                      <Reply className="h-3.5 w-3.5" /> Reply <ExternalLink className="h-3 w-3" />
                    </a>
                    {m.status === "unread" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => updateMessage(m.id, { status: "read" }, "Marked as Read.")}
                        className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Mark Read
                      </button>
                    )}
                    {m.status !== "replied" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => updateMessage(m.id, { status: "replied" }, "Marked as Replied.")}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                      >
                        Mark Replied
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setNoteModal({
                          id: m.id,
                          subject: m.subject,
                          adminNote: m.adminNote || "",
                          markReplied: m.status !== "replied",
                        })
                      }
                      title="Add / Edit Admin Note"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <FileText className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setDeleteTarget({ id: m.id, name: m.name, subject: m.subject })}
                      title="Delete message"
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 disabled:opacity-60 dark:hover:bg-rose-950/40"
                    >
                      {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                  {m.message}
                </p>

                {m.adminNote && (
                  <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
                    <span className="font-bold">Admin Note:</span> {m.adminNote}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Note Modal */}
      {noteModal && (
        <div
          onClick={() => setNoteModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveNote}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Admin Note ({noteModal.id})</h3>
              <button type="button" onClick={() => setNoteModal(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">Subject: {noteModal.subject}</p>
            <textarea
              rows={4}
              maxLength={1000}
              value={noteModal.adminNote}
              onChange={(e) => setNoteModal({ ...noteModal, adminNote: e.target.value })}
              placeholder="Write an internal note (e.g., Called buyer, refunded via Stripe...)"
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-indigo-500 dark:border-slate-700"
            />
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={noteModal.markReplied}
                onChange={(e) => setNoteModal({ ...noteModal, markReplied: e.target.checked })}
              />
              Also mark this message as Replied
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === noteModal.id}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Delete Contact Message?</h3>
            <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
              Delete <span className="font-semibold">{deleteTarget.subject}</span> from {deleteTarget.name}? This cannot be undone.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={handleDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

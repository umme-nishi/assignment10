"use client";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import {
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Store,
  Search,
  RefreshCw,
  ExternalLink,
  Mail,
  Phone,
  Calendar,
  ShieldCheck,
  RotateCcw,
  Inbox,
  X,
} from "lucide-react";

const getAppStatus = (u) => {
  const s = u.sellerApplication?.status;
  if (s === "approved") return "approved";
  if (s === "rejected") return "rejected";
  return "pending";
};

const getVerifStatus = (u) => {
  const s = u.sellerVerification?.status;
  if (s === "rejected") return "rejected";
  if (u.isVerifiedSeller || s === "approved") return "approved";
  return "pending";
};

function getSafeUrl(raw) {
  const value = String(raw || "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (/^www\./i.test(value) || /^[a-z0-9.-]+\.[a-z]{2,}/i.test(value)) {
    return `https://${value}`;
  }
  return "";
}

function formatDate(raw) {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function getInitials(name) {
  return String(name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function AnimatedCount({ value, className = "" }) {
  return (
    <motion.span
      key={value}
      initial={{ scale: 1.35, opacity: 0.4 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.22 }}
      className={`inline-block tabular-nums ${className}`}
    >
      {value}
    </motion.span>
  );
}

function StatusBadge({ status, approvedLabel = "Approved" }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800">
        {approvedLabel === "Verified" ? <BadgeCheck className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3 w-3" />}
        {approvedLabel}
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200/70 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800">
        <XCircle className="h-3 w-3" /> Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/70 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800">
      <Clock className="h-3 w-3" /> Pending
    </span>
  );
}

export default function AdminSellersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyKey, setBusyKey] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // all | apps | verifs
  const [statusFilter, setStatusFilter] = useState("all"); // all | pending | approved | rejected
  const [search, setSearch] = useState("");
  const [confirmAction, setConfirmAction] = useState(null); // { type, id, action, name }

  const load = async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const r = await apiFetch("/api/users/admin/all", { cache: "no-store" });
      setUsers(r.data || []);
    } catch (err) {
      if (!silent) toast.error(err.message || "Failed to load requests.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load(true);
  }, []);

  const apps = useMemo(() => users.filter((u) => u.sellerApplication), [users]);
  const verifs = useMemo(() => users.filter((u) => u.sellerVerification), [users]);

  const appCounts = useMemo(
    () => ({
      all: apps.length,
      pending: apps.filter((u) => getAppStatus(u) === "pending").length,
      approved: apps.filter((u) => getAppStatus(u) === "approved").length,
      rejected: apps.filter((u) => getAppStatus(u) === "rejected").length,
    }),
    [apps]
  );

  const verifCounts = useMemo(
    () => ({
      all: verifs.length,
      pending: verifs.filter((u) => getVerifStatus(u) === "pending").length,
      approved: verifs.filter((u) => getVerifStatus(u) === "approved").length,
      rejected: verifs.filter((u) => getVerifStatus(u) === "rejected").length,
    }),
    [verifs]
  );

  const combinedCounts = {
    all: appCounts.all + verifCounts.all,
    pending: appCounts.pending + verifCounts.pending,
    approved: appCounts.approved + verifCounts.approved,
    rejected: appCounts.rejected + verifCounts.rejected,
  };

  const activeCounts = activeTab === "apps" ? appCounts : activeTab === "verifs" ? verifCounts : combinedCounts;

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((u) => {
      const matchesStatus = statusFilter === "all" || getAppStatus(u) === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const hay = `${u.name || ""} ${u.email || ""} ${u.phone || ""} ${u.sellerApplication?.storeName || ""} ${u.sellerApplication?.storeDescription || ""} ${u.sellerApplication?.phone || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [apps, statusFilter, search]);

  const filteredVerifs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return verifs.filter((u) => {
      const matchesStatus = statusFilter === "all" || getVerifStatus(u) === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const hay = `${u.name || ""} ${u.email || ""} ${u.phone || ""} ${u.sellerVerification?.identityNote || ""} ${u.sellerVerification?.portfolioLink || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [verifs, statusFilter, search]);

  const decideApp = async (id, action) => {
    setBusyKey(`app-${id}`);
    try {
      await apiFetch(`/api/users/admin/seller-application/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      setUsers((prev) =>
        prev.map((u) =>
          (u._id || u.id) === id
            ? {
                ...u,
                role: action === "approved" ? "seller" : u.role,
                sellerApplication: {
                  ...u.sellerApplication,
                  status: action,
                  reviewedAt: new Date().toISOString(),
                },
              }
            : u
        )
      );
      toast.success(action === "approved" ? "Seller application approved!" : "Seller application rejected.");
      load(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyKey("");
      setConfirmAction(null);
    }
  };

  const decideVerif = async (id, action) => {
    setBusyKey(`verif-${id}`);
    try {
      await apiFetch(`/api/users/admin/seller-verification/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      const verified = action === "approved";
      setUsers((prev) =>
        prev.map((u) =>
          (u._id || u.id) === id
            ? {
                ...u,
                isVerifiedSeller: verified,
                sellerVerification: {
                  ...u.sellerVerification,
                  status: action,
                  reviewedAt: new Date().toISOString(),
                },
              }
            : u
        )
      );
      toast.success(verified ? "Seller marked as Verified!" : "Verification badge updated.");
      load(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyKey("");
      setConfirmAction(null);
    }
  };

  const handleConfirm = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "app") decideApp(confirmAction.id, confirmAction.action);
    else decideVerif(confirmAction.id, confirmAction.action);
  };

  const jumpTo = (tab, filter) => {
    setActiveTab(tab);
    setStatusFilter(filter);
  };

  const showAppsSection = activeTab === "all" || activeTab === "apps";
  const showVerifsSection = activeTab === "all" || activeTab === "verifs";

  return (
    <DashboardShell role="admin" title="Seller Applications & Verification Badges">
      {/* Top Subtitle & Actions */}
      <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review pending creator requests — pending counts update live as you approve, verify, or reject.
        </p>
        <button
          onClick={() => load(false)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Interactive Summary Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <motion.button
          whileHover={{ y: -2 }}
          onClick={() => jumpTo("apps", "pending")}
          className={`rounded-2xl border p-5 text-left shadow-sm transition ${
            activeTab === "apps" && statusFilter === "pending"
              ? "border-amber-500 bg-amber-50/40 ring-1 ring-amber-500/40 dark:bg-amber-950/20"
              : "border-slate-200 bg-white hover:border-amber-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-amber-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Store Apps</span>
            <Store className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
            <AnimatedCount value={appCounts.pending} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {appCounts.approved} approved • {appCounts.rejected} rejected
          </p>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          onClick={() => jumpTo("verifs", "pending")}
          className={`rounded-2xl border p-5 text-left shadow-sm transition ${
            activeTab === "verifs" && statusFilter === "pending"
              ? "border-indigo-500 bg-indigo-50/40 ring-1 ring-indigo-500/40 dark:bg-indigo-950/20"
              : "border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Badge Requests</span>
            <ShieldCheck className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
            <AnimatedCount value={verifCounts.pending} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {verifCounts.approved} verified • {verifCounts.rejected} rejected
          </p>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          onClick={() => jumpTo("verifs", "approved")}
          className={`rounded-2xl border p-5 text-left shadow-sm transition ${
            activeTab === "verifs" && statusFilter === "approved"
              ? "border-emerald-500 bg-emerald-50/40 ring-1 ring-emerald-500/40 dark:bg-emerald-950/20"
              : "border-slate-200 bg-white hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Verified Sellers</span>
            <BadgeCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
            <AnimatedCount value={verifCounts.approved} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Active verified creator badges</p>
        </motion.button>

        <motion.button
          whileHover={{ y: -2 }}
          onClick={() => jumpTo("all", "rejected")}
          className={`rounded-2xl border p-5 text-left shadow-sm transition ${
            statusFilter === "rejected"
              ? "border-rose-500 bg-rose-50/40 ring-1 ring-rose-500/40 dark:bg-rose-950/20"
              : "border-slate-200 bg-white hover:border-rose-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-rose-700"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rejected</span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-rose-600 dark:text-rose-400">
            <AnimatedCount value={appCounts.rejected + verifCounts.rejected} />
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Can still be approved later</p>
        </motion.button>
      </div>

      {/* Controls: Section Tabs + Status Pills + Search */}
      <div className="mb-6 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {/* Section Switcher */}
          <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
            {[
              { id: "all", label: "All Sections", pending: combinedCounts.pending },
              { id: "apps", label: "Store Applications", pending: appCounts.pending },
              { id: "verifs", label: "Verified Badges", pending: verifCounts.pending },
            ].map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
                    isActive
                      ? "bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                      tab.pending > 0
                        ? "bg-amber-500 text-white"
                        : "bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                    }`}
                  >
                    <AnimatedCount value={tab.pending} />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, store, email..."
              className="w-full rounded-xl border border-slate-200 bg-transparent py-2 pl-9 pr-8 text-xs outline-none transition focus:border-indigo-500 dark:border-slate-700"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          {[
            { id: "all", label: "All", count: activeCounts.all },
            { id: "pending", label: "Pending", count: activeCounts.pending },
            {
              id: "approved",
              label: activeTab === "verifs" ? "Verified" : activeTab === "apps" ? "Approved" : "Approved / Verified",
              count: activeCounts.approved,
            },
            { id: "rejected", label: "Rejected", count: activeCounts.rejected },
          ].map((pill) => {
            const active = statusFilter === pill.id;
            return (
              <button
                key={pill.id}
                onClick={() => setStatusFilter(pill.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {pill.label}
                <span className={`text-[10px] ${active ? "text-indigo-100" : "text-slate-400"}`}>
                  (<AnimatedCount value={pill.count} />)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-200/70 dark:border-slate-800 dark:bg-slate-800/50" />
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {/* Seller Store Applications Section */}
          {showAppsSection && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Store className="h-5 w-5 text-indigo-500" />
                  <h2 className="text-lg font-bold">Seller Store Applications</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      appCounts.pending > 0
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                    }`}
                  >
                    <AnimatedCount value={appCounts.pending} /> Pending
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {appCounts.approved} approved • {appCounts.all} total
                </span>
              </div>

              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredApps.length === 0 ? (
                    <motion.div
                      key="apps-empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900"
                    >
                      <Inbox className="h-8 w-8 text-slate-400" />
                      <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        No matching store applications
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {statusFilter !== "all" || search
                          ? "Try switching the status filter or clearing your search."
                          : "New buyer applications to become sellers will appear here."}
                      </p>
                    </motion.div>
                  ) : (
                    filteredApps.map((u) => {
                      const id = u._id || u.id;
                      const status = getAppStatus(u);
                      const isApproved = status === "approved";
                      const isRejected = status === "rejected";
                      const isBusy = busyKey === `app-${id}`;
                      const portfolio = getSafeUrl(u.sellerApplication?.portfolioUrl);
                      const appliedDate = formatDate(u.sellerApplication?.appliedAt);
                      const reviewedDate = formatDate(u.sellerApplication?.reviewedAt);

                      return (
                        <motion.div
                          key={id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.2 }}
                          className={`rounded-2xl border bg-white p-5 shadow-sm transition dark:bg-slate-900 ${
                            isApproved
                              ? "border-emerald-200 dark:border-emerald-900/70"
                              : isRejected
                              ? "border-rose-200/80 dark:border-rose-900/60"
                              : "border-slate-200 hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-700"
                          }`}
                        >
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-3.5">
                              {u.sellerApplication?.storeLogo ? (
                                <img
                                  src={u.sellerApplication.storeLogo}
                                  alt={u.sellerApplication.storeName}
                                  className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                                />
                              ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-extrabold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                                  {getInitials(u.sellerApplication?.storeName || u.name)}
                                </div>
                              )}

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                    {u.sellerApplication?.storeName}
                                  </h3>
                                  <StatusBadge status={status} approvedLabel="Approved" />
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="font-medium text-slate-700 dark:text-slate-300">{u.name}</span>
                                  <span className="inline-flex items-center gap-1">
                                    <Mail className="h-3 w-3" /> {u.email}
                                  </span>
                                  {(u.sellerApplication?.phone || u.phone) && (
                                    <span className="inline-flex items-center gap-1">
                                      <Phone className="h-3 w-3" /> {u.sellerApplication?.phone || u.phone}
                                    </span>
                                  )}
                                  {appliedDate && (
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar className="h-3 w-3" /> Applied {appliedDate}
                                    </span>
                                  )}
                                </div>

                                <p className="pt-1 text-sm text-slate-600 dark:text-slate-300">
                                  {u.sellerApplication?.storeDescription}
                                </p>

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                  {portfolio && (
                                    <a
                                      href={portfolio}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" /> View Portfolio
                                    </a>
                                  )}
                                  {reviewedDate && status !== "pending" && (
                                    <span className="text-[11px] text-slate-400">
                                      Reviewed {reviewedDate}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                              {isApproved ? (
                                <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                  <CheckCircle2 className="h-4 w-4" /> Approved
                                </span>
                              ) : isRejected ? (
                                <button
                                  disabled={isBusy}
                                  onClick={() => decideApp(id, "approved")}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                                  Approve Instead
                                </button>
                              ) : (
                                <>
                                  <button
                                    disabled={isBusy}
                                    onClick={() => decideApp(id, "approved")}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                                  >
                                    {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                    Approve
                                  </button>
                                  <button
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmAction({
                                        type: "app",
                                        id,
                                        action: "rejected",
                                        title: "Reject Store Application?",
                                        desc: `This will reject "${u.sellerApplication?.storeName}" by ${u.name}. You can still approve it later.`,
                                        confirmLabel: "Reject Application",
                                      })
                                    }
                                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>
            </section>
          )}

          {/* Verified Badge Requests Section */}
          {showVerifsSection && (
            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <BadgeCheck className="h-5 w-5 text-indigo-500" />
                  <h2 className="text-lg font-bold">Verified Badge Requests</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      verifCounts.pending > 0
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
                    }`}
                  >
                    <AnimatedCount value={verifCounts.pending} /> Pending
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {verifCounts.approved} verified • {verifCounts.all} total
                </span>
              </div>

              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredVerifs.length === 0 ? (
                    <motion.div
                      key="verifs-empty"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900"
                    >
                      <Inbox className="h-8 w-8 text-slate-400" />
                      <p className="mt-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                        No matching verification requests
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {statusFilter !== "all" || search
                          ? "Try switching the status filter or clearing your search."
                          : "Sellers who request a Verified Creator badge will appear here."}
                      </p>
                    </motion.div>
                  ) : (
                    filteredVerifs.map((u) => {
                      const id = u._id || u.id;
                      const status = getVerifStatus(u);
                      const isVerified = status === "approved";
                      const isRejected = status === "rejected";
                      const isBusy = busyKey === `verif-${id}`;
                      const portfolioLink = getSafeUrl(u.sellerVerification?.portfolioLink);
                      const submittedDate = formatDate(u.sellerVerification?.submittedAt);
                      const reviewedDate = formatDate(u.sellerVerification?.reviewedAt);

                      return (
                        <motion.div
                          key={id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.2 }}
                          className={`rounded-2xl border bg-white p-5 shadow-sm transition dark:bg-slate-900 ${
                            isVerified
                              ? "border-emerald-200 dark:border-emerald-900/70"
                              : isRejected
                              ? "border-rose-200/80 dark:border-rose-900/60"
                              : "border-slate-200 hover:border-indigo-300 dark:border-slate-800 dark:hover:border-indigo-700"
                          }`}
                        >
                          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-3.5">
                              {u.image ? (
                                <img
                                  src={u.image}
                                  alt={u.name}
                                  className="h-12 w-12 shrink-0 rounded-full border border-slate-200 object-cover dark:border-slate-700"
                                />
                              ) : (
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-extrabold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                                  {getInitials(u.name)}
                                </div>
                              )}

                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{u.name}</h3>
                                  <StatusBadge status={status} approvedLabel="Verified" />
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                                  <span className="inline-flex items-center gap-1">
                                    <Mail className="h-3 w-3" /> {u.email}
                                  </span>
                                  {submittedDate && (
                                    <span className="inline-flex items-center gap-1">
                                      <Calendar className="h-3 w-3" /> Requested {submittedDate}
                                    </span>
                                  )}
                                </div>

                                <p className="pt-1 text-sm text-slate-600 dark:text-slate-300">
                                  {u.sellerVerification?.identityNote}
                                </p>

                                <div className="flex flex-wrap items-center gap-3 pt-1">
                                  {portfolioLink && (
                                    <a
                                      href={portfolioLink}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                      <span className="max-w-xs truncate">{u.sellerVerification.portfolioLink}</span>
                                    </a>
                                  )}
                                  {reviewedDate && status !== "pending" && (
                                    <span className="text-[11px] text-slate-400">
                                      Reviewed {reviewedDate}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                              {isVerified ? (
                                <>
                                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    <BadgeCheck className="h-4 w-4" /> Verified
                                  </span>
                                  <button
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmAction({
                                        type: "verif",
                                        id,
                                        action: "rejected",
                                        title: "Revoke Verified Badge?",
                                        desc: `This will remove the Verified badge from ${u.name} and their product listings. You can re-verify them anytime.`,
                                        confirmLabel: "Revoke Badge",
                                      })
                                    }
                                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-rose-300 hover:text-rose-600 disabled:opacity-60 dark:border-slate-700 dark:text-slate-400 dark:hover:border-rose-700 dark:hover:text-rose-400"
                                  >
                                    Revoke
                                  </button>
                                </>
                              ) : isRejected ? (
                                <button
                                  disabled={isBusy}
                                  onClick={() => decideVerif(id, "approved")}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                                >
                                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
                                  Verify Seller
                                </button>
                              ) : (
                                <>
                                  <button
                                    disabled={isBusy}
                                    onClick={() => decideVerif(id, "approved")}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
                                  >
                                    {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
                                    Verify
                                  </button>
                                  <button
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmAction({
                                        type: "verif",
                                        id,
                                        action: "rejected",
                                        title: "Reject Verification Request?",
                                        desc: `This will reject the Verified badge request from ${u.name}. You can approve it later if needed.`,
                                        confirmLabel: "Reject Request",
                                      })
                                    }
                                    className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-600 hover:text-white disabled:opacity-60 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Confirmation Modal for Reject / Revoke */}
      <AnimatePresence>
        {confirmAction && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => !busyKey && setConfirmAction(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
                  <XCircle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{confirmAction.title}</h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{confirmAction.desc}</p>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2">
                <button
                  disabled={Boolean(busyKey)}
                  onClick={() => setConfirmAction(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  disabled={Boolean(busyKey)}
                  onClick={handleConfirm}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {busyKey && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {confirmAction.confirmLabel}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
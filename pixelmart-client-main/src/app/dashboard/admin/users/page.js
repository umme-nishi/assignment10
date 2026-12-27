"use client";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch } from "@/lib/api";
import { toast } from "sonner";
import { BadgeCheck, CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";

export default function AdminSellersPage() {
  const [users, setUsers] = useState([]);
  const [busyKey, setBusyKey] = useState("");

  const load = () => {
    apiFetch("/api/users/admin/all", { cache: "no-store" })
      .then((r) => setUsers(r.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const apps = users.filter((u) => u.sellerApplication);
  const verifs = users.filter((u) => u.sellerVerification);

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
                sellerApplication: { ...u.sellerApplication, status: action },
              }
            : u
        )
      );
      toast.success(`Seller application ${action}.`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyKey("");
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
                sellerVerification: { ...u.sellerVerification, status: action },
              }
            : u
        )
      );
      toast.success(verified ? "Seller marked as Verified." : "Verification rejected.");
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyKey("");
    }
  };

  return (
    <DashboardShell role="admin" title="Seller Applications & Verification Badges">
      {/* Seller Store Applications */}
      <h2 className="mb-3 text-lg font-bold">Seller Store Applications ({apps.length})</h2>
      <div className="space-y-4">
        {apps.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No applications yet.
          </div>
        ) : (
          apps.map((u) => {
            const id = u._id || u.id;
            const appStatus = u.sellerApplication?.status || "pending";
            const isApproved = appStatus === "approved";
            const isRejected = appStatus === "rejected";
            const isBusy = busyKey === `app-${id}`;

            return (
              <div
                key={id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  {u.sellerApplication.storeLogo && (
                    <img
                      src={u.sellerApplication.storeLogo}
                      alt={u.sellerApplication.storeName}
                      className="h-12 w-12 rounded-full object-cover"
                    />
                  )}
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold">{u.sellerApplication.storeName}</h3>
                      {isApproved && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Approved
                        </span>
                      )}
                      {isRejected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          <XCircle className="h-3 w-3" /> Rejected
                        </span>
                      )}
                      {!isApproved && !isRejected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                          <Clock className="h-3 w-3" /> Pending
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">
                      {u.name} ({u.email}) • {u.sellerApplication.phone || u.phone || "No phone"}
                    </p>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                      {u.sellerApplication.storeDescription}
                    </p>
                    {u.sellerApplication.portfolioUrl && (
                      <a
                        href={u.sellerApplication.portfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                      >
                        {u.sellerApplication.portfolioUrl}
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isApproved ? (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Approved
                    </span>
                  ) : isRejected ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                        <XCircle className="h-3.5 w-3.5" /> Rejected
                      </span>
                      <button
                        disabled={isBusy}
                        onClick={() => decideApp(id, "approved")}
                        className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Approve"}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        disabled={isBusy}
                        onClick={() => decideApp(id, "approved")}
                        className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Approve"}
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => decideApp(id, "rejected")}
                        className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Verified Badge Requests */}
      <h2 className="mb-3 mt-10 text-lg font-bold">Verified Badge Requests ({verifs.length})</h2>
      <div className="space-y-4">
        {verifs.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            No verification requests yet.
          </div>
        ) : (
          verifs.map((u) => {
            const id = u._id || u.id;
            const isVerified = Boolean(u.isVerifiedSeller || u.sellerVerification?.status === "approved");
            const isRejected = !isVerified && u.sellerVerification?.status === "rejected";
            const isBusy = busyKey === `verif-${id}`;

            return (
              <div
                key={id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold">
                      {u.name} ({u.email})
                    </h3>
                    {isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <BadgeCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    )}
                    {isRejected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                        <XCircle className="h-3 w-3" /> Rejected
                      </span>
                    )}
                    {!isVerified && !isRejected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <Clock className="h-3 w-3" /> Pending
                      </span>
                    )}
                  </div>
                  <a
                    href={u.sellerVerification.portfolioLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {u.sellerVerification.portfolioLink}
                  </a>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    {u.sellerVerification.identityNote}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {isVerified ? (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <BadgeCheck className="h-4 w-4" /> Verified
                      </span>
                      <button
                        disabled={isBusy}
                        onClick={() => decideVerif(id, "rejected")}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:border-rose-300 hover:text-rose-600 disabled:opacity-60 dark:border-slate-700 dark:text-slate-400"
                      >
                        Revoke
                      </button>
                    </>
                  ) : isRejected ? (
                    <>
                      <span className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                        <XCircle className="h-3.5 w-3.5" /> Rejected
                      </span>
                      <button
                        disabled={isBusy}
                        onClick={() => decideVerif(id, "approved")}
                        className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Verify"}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        disabled={isBusy}
                        onClick={() => decideVerif(id, "approved")}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Verify"}
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => decideVerif(id, "rejected")}
                        className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </DashboardShell>
  );
}
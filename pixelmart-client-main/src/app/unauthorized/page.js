import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 text-center">
      <ShieldAlert className="h-14 w-14 text-rose-500" />
      <h1 className="mt-4 text-3xl font-extrabold">403 — Unauthorized Access</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
        You do not have permission to access this role-protected area.
      </p>
      <Link href="/" className="mt-6 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white">
        Return Home
      </Link>
    </div>
  );
}

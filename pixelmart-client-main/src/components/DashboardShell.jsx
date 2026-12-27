"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  CreditCard,
  DollarSign,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  PlusCircle,
  ShoppingBag,
  Star,
  Store,
  Tag,
  TrendingUp,
  User,
  Users,
  X,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { apiFetch } from "@/lib/api";

const navConfig = {
  buyer: [
    { label: "Overview", href: "/dashboard/buyer", icon: LayoutDashboard },
    { label: "My Purchases", href: "/dashboard/buyer/purchases", icon: ShoppingBag },
    { label: "My Reviews", href: "/dashboard/buyer/reviews", icon: Star },
    { label: "Profile", href: "/dashboard/buyer/profile", icon: User },
  ],
  seller: [
    { label: "Overview", href: "/dashboard/seller", icon: LayoutDashboard },
    { label: "Add Product", href: "/dashboard/seller/products/add", icon: PlusCircle },
    { label: "My Products", href: "/dashboard/seller/products", icon: Package },
    { label: "Sales & Chat", href: "/dashboard/seller/sales", icon: TrendingUp },
    { label: "Earnings", href: "/dashboard/seller/earnings", icon: DollarSign },
    { label: "Reviews", href: "/dashboard/seller/reviews", icon: Star },
    { label: "Verification", href: "/dashboard/seller/verification", icon: BadgeCheck },
    { label: "Profile", href: "/dashboard/seller/profile", icon: User },
  ],
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Users", href: "/dashboard/admin/users", icon: Users },
    { label: "Sellers & Badges", href: "/dashboard/admin/sellers", icon: Store, badgeKey: "sellers" },
    { label: "Products", href: "/dashboard/admin/products", icon: Package, badgeKey: "products" },
    { label: "Orders", href: "/dashboard/admin/orders", icon: ShoppingBag },
    { label: "Payments", href: "/dashboard/admin/payments", icon: CreditCard },
    { label: "Reviews", href: "/dashboard/admin/reviews", icon: Star },
    { label: "Coupons", href: "/dashboard/admin/coupons", icon: Tag },
    { label: "Messages", href: "/dashboard/admin/messages", icon: Mail, badgeKey: "messages" },
    { label: "Profile", href: "/dashboard/admin/profile", icon: User },
  ],
};

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200";

export default function DashboardShell({ role, title, children }) {
  const { data: session, isPending } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState(null);
  const [authorized, setAuthorized] = useState(false);
  const [adminBadges, setAdminBadges] = useState({ sellers: 0, products: 0, messages: 0 });

  const sessionUserId = session?.user?.id;
  const sessionRole = (session?.user?.role || "buyer").toLowerCase();

  useEffect(() => {
    if (isPending) return;

    if (!sessionUserId) {
      setAuthorized(false);
      setProfile(null);
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    let active = true;

    apiFetch("/api/users/me", { cache: "no-store" })
      .then((res) => {
        if (!active) return;
        const me = res?.data || null;
        setProfile(me);

        const effectiveRole = (me?.role || sessionRole).toLowerCase();
        const canAccess = effectiveRole === role || effectiveRole === "admin";

        if (!canAccess) {
          setAuthorized(false);
          router.replace("/unauthorized");
          return;
        }
        setAuthorized(true);
      })
      .catch(() => {
        if (!active) return;
        const canAccess = sessionRole === role || sessionRole === "admin";
        if (!canAccess) {
          setAuthorized(false);
          router.replace("/unauthorized");
          return;
        }
        setAuthorized(true);
      });

    return () => {
      active = false;
    };
  }, [isPending, sessionUserId, sessionRole, role, pathname, router]);

  useEffect(() => {
    if (!authorized || role !== "admin") return;

    let active = true;
    Promise.allSettled([
      apiFetch("/api/analytics/admin", { cache: "no-store" }),
      apiFetch("/api/contact/admin/all", { cache: "no-store" }),
    ]).then(([analyticsRes, contactRes]) => {
      if (!active) return;
      const d = analyticsRes.status === "fulfilled" ? analyticsRes.value?.data || {} : {};
      const unreadMessages = contactRes.status === "fulfilled" ? contactRes.value?.unreadCount || 0 : 0;
      setAdminBadges({
        sellers: (d.pendingSellerApps || 0) + (d.pendingVerifications || 0),
        products: d.pendingApprovals || 0,
        messages: unreadMessages,
      });
    });

    return () => {
      active = false;
    };
  }, [authorized, role, pathname]);

  const handleLogout = async () => {
    await signOut();
    setProfile(null);
    setAuthorized(false);
    router.replace("/login");
    router.refresh();
  };

  if (isPending || !sessionUserId || !authorized) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  const displayName = profile?.name || session.user.name;
  const displayImage = profile?.image || session.user.image || DEFAULT_AVATAR;
  const displayRole = (profile?.role || sessionRole).toLowerCase();
  const links = navConfig[role] || navConfig.buyer;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 lg:hidden">
        <span className="font-bold capitalize">{role} Menu</span>
        <button
          type="button"
          onClick={() => setSidebarOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="rounded-lg p-1.5"
        >
          {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <aside className={`${sidebarOpen ? "block" : "hidden"} w-full shrink-0 lg:block lg:w-64`}>
        <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
            <img src={displayImage} alt={displayName} className="h-11 w-11 rounded-full object-cover" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{displayName}</p>
              <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                {displayRole}
              </span>
            </div>
          </div>

          <nav className="space-y-1">
            {links.map(({ label, href, icon: Icon, badgeKey }) => {
              const active = pathname === href;
              const badgeCount = badgeKey ? adminBadges[badgeKey] || 0 : 0;

              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </span>
                  {badgeCount > 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold tabular-nums ${
                        active ? "bg-white/25 text-white" : "bg-amber-500 text-white"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 space-y-1 border-t border-slate-100 pt-4 dark:border-slate-800">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Store
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {title && <h1 className="mb-6 text-2xl font-extrabold">{title}</h1>}
        {children}
      </div>
    </div>
  );
}

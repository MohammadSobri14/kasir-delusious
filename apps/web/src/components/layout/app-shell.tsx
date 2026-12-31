"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  LogOut,
  Package,
  PlusCircle,
  RefreshCw,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Store,
  Wallet,
} from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { ThemeSwitch } from "@/components/theme/theme-switch";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserRole } from "@/types/api";

interface NavAccent {
  activeRow: string;
  activeIcon: string;
  idleIcon: string;
  mobileActive: string;
}

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  showInMobileNav?: boolean;
  accent: NavAccent;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/pos",
    label: "Kasir",
    mobileLabel: "Kasir",
    icon: ShoppingBag,
    roles: ["owner", "cashier"],
    showInMobileNav: true,
    accent: {
      activeRow:
        "bg-teal-50 text-teal-800 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-200 dark:ring-teal-500/30",
      activeIcon: "bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950",
      idleIcon:
        "bg-teal-50/90 text-teal-600 dark:bg-teal-500/10 dark:text-teal-400",
      mobileActive:
        "text-teal-700 bg-teal-50/90 dark:text-teal-300 dark:bg-teal-500/15",
    },
  },
  {
    href: "/expenses",
    label: "Catat Biaya",
    mobileLabel: "Catat",
    icon: PlusCircle,
    roles: ["owner", "cashier"],
    showInMobileNav: true,
    accent: {
      activeRow:
        "bg-amber-50 text-amber-900 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-500/30",
      activeIcon:
        "bg-amber-500 text-white dark:bg-amber-400 dark:text-slate-950",
      idleIcon:
        "bg-amber-50/90 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400",
      mobileActive:
        "text-amber-700 bg-amber-50/90 dark:text-amber-300 dark:bg-amber-500/15",
    },
  },
  {
    href: "/purchases",
    label: "Belanja Modal",
    mobileLabel: "Kulakan",
    icon: ShoppingCart,
    roles: ["owner"],
    showInMobileNav: false,
    accent: {
      activeRow:
        "bg-sky-50 text-sky-900 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-200 dark:ring-sky-500/30",
      activeIcon: "bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950",
      idleIcon: "bg-sky-50/90 text-sky-600 dark:bg-sky-500/10 dark:text-sky-400",
      mobileActive:
        "text-sky-700 bg-sky-50/90 dark:text-sky-300 dark:bg-sky-500/15",
    },
  },
  {
    href: "/products",
    label: "Produk",
    mobileLabel: "Produk",
    icon: Package,
    roles: ["owner"],
    showInMobileNav: true,
    accent: {
      activeRow:
        "bg-violet-50 text-violet-900 ring-1 ring-violet-200/80 dark:bg-violet-500/15 dark:text-violet-200 dark:ring-violet-500/30",
      activeIcon:
        "bg-violet-600 text-white dark:bg-violet-400 dark:text-slate-950",
      idleIcon:
        "bg-violet-50/90 text-violet-600 dark:bg-violet-500/10 dark:text-violet-400",
      mobileActive:
        "text-violet-700 bg-violet-50/90 dark:text-violet-300 dark:bg-violet-500/15",
    },
  },
  {
    href: "/reports",
    label: "Laporan",
    mobileLabel: "Laporan",
    icon: BarChart3,
    roles: ["owner"],
    showInMobileNav: true,
    accent: {
      activeRow:
        "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-500/30",
      activeIcon:
        "bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950",
      idleIcon:
        "bg-emerald-50/90 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400",
      mobileActive:
        "text-emerald-700 bg-emerald-50/90 dark:text-emerald-300 dark:bg-emerald-500/15",
    },
  },
  {
    href: "/closing",
    label: "Kasir Harian",
    mobileLabel: "Tutup Kas",
    icon: Wallet,
    roles: ["owner", "cashier"],
    showInMobileNav: true,
    accent: {
      activeRow:
        "bg-indigo-50 text-indigo-900 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-200 dark:ring-indigo-500/30",
      activeIcon:
        "bg-indigo-600 text-white dark:bg-indigo-400 dark:text-slate-950",
      idleIcon:
        "bg-indigo-50/90 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400",
      mobileActive:
        "text-indigo-700 bg-indigo-50/90 dark:text-indigo-300 dark:bg-indigo-500/15",
    },
  },
];

const OWNER_ONLY_PREFIXES = ["/products", "/purchases", "/reports"];

function isRouteActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, isLoading, error, refetch, signOut } = useAuthUser();

  const activeRole: UserRole | null = user?.role ?? null;
  const desktopItems = activeRole
    ? NAV_ITEMS.filter((item) => item.roles.includes(activeRole))
    : NAV_ITEMS.filter((item) => item.roles.includes("cashier"));
  const mobileItems = desktopItems.filter((item) => item.showInMobileNav);

  const isOwnerOnlyRoute = OWNER_ONLY_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
  const isForbiddenForUser =
    !isLoading && user !== null && isOwnerOnlyRoute && user.role !== "owner";
  const hasAuthError = !isLoading && (Boolean(error) || user === null);
  const hideChildren =
    hasAuthError || isForbiddenForUser || (isLoading && isOwnerOnlyRoute);

  const roleLabel =
    user?.role === "owner"
      ? "Pemilik"
      : user?.role === "cashier"
        ? "Kasir"
        : null;

  const errorMessage =
    error instanceof Error
      ? error.message
      : "Gagal memuat profil akun dari server.";

  return (
    <div className="flex min-h-dvh bg-warung-canvas text-foreground">
      {/* Desktop Sidebar (>= 768px) */}
      <aside className="hidden w-64 shrink-0 border-r border-border bg-sidebar/90 backdrop-blur-md md:flex md:flex-col">
        <div className="flex h-16 items-center gap-3 border-b border-border px-4">
          <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white shadow-[0_6px_16px_-6px_rgba(14,165,233,0.6)]">
            <Store className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">
              Kedai Delusious
            </p>
            <p className="text-xs text-muted-foreground">Kasir & Laba Rugi</p>
          </div>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-1.5 p-3">
          {desktopItems.map((item) => {
            const active = isRouteActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex min-h-11 items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition-all ${
                  active
                    ? `${item.accent.activeRow} font-semibold shadow-2xs`
                    : "text-muted-foreground hover:bg-secondary/80 hover:text-foreground"
                }`}
              >
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                    active ? item.accent.activeIcon : item.accent.idleIcon
                  }`}
                >
                  <Icon className="size-4" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
          {isLoading ? (
            <div className="space-y-1.5 pt-1">
              <Skeleton className="h-11 w-full rounded-xl" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
          ) : null}
        </nav>

        {/* Theme Switch + Profile Footer */}
        <div className="space-y-2.5 border-t border-border p-3">
          <div className="flex items-center justify-between rounded-xl border border-border/80 bg-secondary/50 px-3 py-1">
            <span className="text-xs font-medium text-muted-foreground">
              Tema Layar
            </span>
            <ThemeSwitch size="sm" />
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/80 px-3 py-2.5">
            {isLoading ? (
              <div className="w-full space-y-1.5 py-0.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-4 w-16 rounded-full" />
              </div>
            ) : (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {user?.full_name ?? "Akun"}
                </p>
                {roleLabel ? (
                  <span
                    className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      user?.role === "owner"
                        ? "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300"
                        : "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300"
                    }`}
                  >
                    {roleLabel}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          <Button
            type="button"
            variant="ghost"
            onClick={() => signOut()}
            className="h-11 w-full justify-start gap-2.5 rounded-xl text-muted-foreground hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
          >
            <LogOut className="size-4" />
            Keluar
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar (< 768px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/85 px-3.5 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 via-sky-500 to-indigo-500 text-white">
              <Store className="size-4" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold text-foreground">
                Delusious
              </span>
              {isLoading ? (
                <Skeleton className="h-5 w-12 rounded-full" />
              ) : roleLabel ? (
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    user?.role === "owner"
                      ? "bg-teal-100 text-teal-800 dark:bg-teal-500/20 dark:text-teal-300"
                      : "bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300"
                  }`}
                >
                  {roleLabel}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <ThemeSwitch size="sm" />
            <button
              type="button"
              onClick={() => signOut()}
              aria-label="Keluar dari akun"
              className="flex size-11 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/15 dark:hover:text-rose-300"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pt-4 pb-24 md:px-6 md:py-6 md:pb-6">
          {hasAuthError ? (
            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-border bg-card p-6 text-center card-elevated">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300">
                <AlertTriangle className="size-6" />
              </div>
              <h1 className="text-lg font-bold text-foreground">
                Tidak Dapat Membuka Kasir
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {errorMessage}
              </p>
              <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <Button
                  type="button"
                  onClick={() => refetch()}
                  className="h-11 rounded-xl bg-primary px-4 text-primary-foreground hover:bg-primary-hover"
                >
                  <RefreshCw className="size-4" />
                  Coba Lagi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => signOut()}
                  className="h-11 rounded-xl px-4"
                >
                  <LogOut className="size-4" />
                  Keluar
                </Button>
              </div>
            </div>
          ) : null}

          {isForbiddenForUser ? (
            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-border bg-card p-6 text-center card-elevated">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                <ShieldAlert className="size-6" />
              </div>
              <h1 className="text-lg font-bold text-foreground">
                Akses Khusus Pemilik
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Halaman ini hanya dapat dibuka oleh akun Pemilik (Owner).
              </p>
              <Button
                render={<Link href="/pos" />}
                className="mt-5 h-11 rounded-xl bg-primary px-5 text-primary-foreground hover:bg-primary-hover"
              >
                Kembali ke Kasir
              </Button>
            </div>
          ) : null}

          {isLoading && isOwnerOnlyRoute ? (
            <div className="mx-auto max-w-5xl space-y-4">
              <Skeleton className="h-7 w-48 rounded-lg" />
              <Skeleton className="h-44 w-full rounded-2xl" />
            </div>
          ) : null}

          <div className={hideChildren ? "hidden" : undefined}>{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/90 backdrop-blur-md md:hidden"
      >
        <div
          className="grid h-16 items-center gap-1 px-1.5"
          style={{
            gridTemplateColumns: `repeat(${mobileItems.length}, minmax(0, 1fr))`,
          }}
        >
          {mobileItems.map((item) => {
            const active = isRouteActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-all ${
                  active
                    ? `${item.accent.mobileActive} font-semibold`
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className={`size-5 ${active ? "stroke-[2.25]" : ""}`} />
                <span className="truncate">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

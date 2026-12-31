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
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { UserRole } from "@/types/api";

interface NavItem {
  href: string;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: UserRole[];
  showInMobileNav?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/pos",
    label: "Kasir",
    mobileLabel: "Kasir",
    icon: ShoppingBag,
    roles: ["owner", "cashier"],
    showInMobileNav: true,
  },
  {
    href: "/expenses",
    label: "Catat Biaya",
    mobileLabel: "Catat",
    icon: PlusCircle,
    roles: ["owner", "cashier"],
    showInMobileNav: true,
  },
  {
    href: "/purchases",
    label: "Belanja Modal",
    mobileLabel: "Kulakan",
    icon: ShoppingCart,
    roles: ["owner"],
    showInMobileNav: false,
  },
  {
    href: "/products",
    label: "Produk",
    mobileLabel: "Produk",
    icon: Package,
    roles: ["owner"],
    showInMobileNav: true,
  },
  {
    href: "/reports",
    label: "Laporan",
    mobileLabel: "Laporan",
    icon: BarChart3,
    roles: ["owner"],
    showInMobileNav: true,
  },
  {
    href: "/closing",
    label: "Kasir Harian",
    mobileLabel: "Tutup Kas",
    icon: Wallet,
    roles: ["owner", "cashier"],
    showInMobileNav: true,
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
    <div className="flex min-h-dvh bg-background text-foreground">
      {/* Desktop Sidebar (>= 768px) */}
      <aside className="hidden w-60 shrink-0 border-r border-border bg-card md:flex md:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-border px-4">
          <div className="flex size-9 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-200/80">
            <Store className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">
              Kedai Delusious
            </p>
            <p className="text-xs text-muted-foreground">Kasir & Laba Rugi</p>
          </div>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-1 p-3">
          {desktopItems.map((item) => {
            const active = isRouteActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 font-semibold text-teal-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-foreground"
                }`}
              >
                <Icon className="size-5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {isLoading ? (
            <div className="space-y-1 pt-1">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ) : null}
        </nav>

        <div className="border-t border-border p-3">
          <div className="mb-2.5 flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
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
                    className={`mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      user?.role === "owner"
                        ? "bg-teal-100 text-teal-800"
                        : "bg-slate-200 text-slate-700"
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
            className="h-11 w-full justify-start gap-2.5 rounded-lg text-slate-600 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="size-4" />
            Keluar
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Top Bar (< 768px) */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 md:hidden">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Store className="size-4" />
            </div>
            <span className="text-sm font-bold text-foreground">
              Kedai Delusious
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isLoading ? (
              <Skeleton className="h-5 w-14 rounded-full" />
            ) : roleLabel ? (
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  user?.role === "owner"
                    ? "bg-teal-100 text-teal-800"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {roleLabel}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => signOut()}
              aria-label="Keluar dari akun"
              className="flex size-11 items-center justify-center rounded-lg text-slate-600 transition hover:bg-red-50 hover:text-red-700"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 pt-4 pb-24 md:px-6 md:py-6 md:pb-6">
          {hasAuthError ? (
            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-xs">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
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
                  className="h-11 rounded-lg bg-primary px-4 text-primary-foreground hover:bg-primary-hover"
                >
                  <RefreshCw className="size-4" />
                  Coba Lagi
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => signOut()}
                  className="h-11 rounded-lg px-4"
                >
                  <LogOut className="size-4" />
                  Keluar
                </Button>
              </div>
            </div>
          ) : null}

          {isForbiddenForUser ? (
            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-border bg-card p-6 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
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
                className="mt-5 h-11 rounded-lg bg-primary px-5 text-primary-foreground hover:bg-primary-hover"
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
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-xs md:hidden"
      >
        <div
          className="grid h-16 items-center px-1"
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
                className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "font-semibold text-teal-700"
                    : "text-slate-500 hover:text-foreground"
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

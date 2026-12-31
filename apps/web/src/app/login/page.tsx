import * as React from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { ThemeSwitch } from "@/components/theme/theme-switch";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Masuk",
};

function LoginCardFallback() {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4 card-elevated">
      <div className="flex flex-col items-center gap-2">
        <Skeleton className="size-12 rounded-xl" />
        <Skeleton className="h-6 w-36" />
        <Skeleton className="h-4 w-52" />
      </div>
      <Skeleton className="h-12 w-full rounded-lg" />
      <Skeleton className="h-12 w-full rounded-lg" />
      <Skeleton className="h-12 w-full rounded-lg" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative flex min-h-dvh flex-1 flex-col items-center justify-center bg-warung-canvas px-4 py-10">
      <div className="fixed top-4 right-4 z-20 rounded-full border border-border/80 bg-card/85 px-3 py-0.5 shadow-sm backdrop-blur-md">
        <ThemeSwitch size="sm" showLabel />
      </div>

      <React.Suspense fallback={<LoginCardFallback />}>
        <LoginForm />
      </React.Suspense>
    </main>
  );
}

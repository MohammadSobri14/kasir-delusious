import * as React from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Masuk",
};

function LoginCardFallback() {
  return (
    <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-6 space-y-4">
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
    <main className="flex min-h-dvh flex-1 flex-col items-center justify-center bg-background px-4 py-8">
      <React.Suspense fallback={<LoginCardFallback />}>
        <LoginForm />
      </React.Suspense>
    </main>
  );
}

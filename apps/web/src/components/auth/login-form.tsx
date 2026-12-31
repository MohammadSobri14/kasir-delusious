"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Gamepad2,
  IceCreamCone,
  Loader2,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/providers";

function mapSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah. Silakan periksa kembali.";
  }
  if (lower.includes("email not confirmed")) {
    return "Email akun ini belum dikonfirmasi di Supabase Auth.";
  }
  if (lower.includes("too many requests")) {
    return "Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.";
  }
  if (lower.includes("fetch") || lower.includes("network")) {
    return "Koneksi internet terputus. Pastikan jaringan aktif sebelum masuk.";
  }
  return "Gagal masuk ke akun. Silakan coba beberapa saat lagi.";
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage("Email dan kata sandi wajib diisi.");
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        setErrorMessage(mapSupabaseAuthError(error.message));
        return;
      }

      const nextParam = searchParams.get("next");
      const target =
        nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
          ? nextParam
          : "/pos";

      showToast("Berhasil masuk. Membuka layar kasir...", "success");
      router.replace(target);
      router.refresh();
    } catch {
      setErrorMessage("Koneksi internet terputus. Silakan coba kembali.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-card/95 backdrop-blur-md card-elevated">
      {/* Multi-tone top accent bar mencerminkan 3 kategori Kedai Delusious */}
      <div
        aria-hidden="true"
        className="h-1.5 w-full bg-gradient-to-r from-teal-500 via-sky-500 via-60% to-amber-500"
      />

      <div className="p-6 sm:p-7">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex size-13 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-sky-600 text-white shadow-[0_8px_20px_-6px_rgba(13,148,136,0.55)]">
            <Store className="size-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Kedai Delusious
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kasir cepat & catatan laba rugi warung
          </p>

          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300">
              <UtensilsCrossed className="size-3" />
              F&B
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300">
              <IceCreamCone className="size-3" />
              Es Krim AICE
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-800 dark:border-violet-500/25 dark:bg-violet-500/15 dark:text-violet-300">
              <Gamepad2 className="size-3" />
              Mainan
            </span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label
              htmlFor="email"
              className="text-sm font-medium text-foreground"
            >
              Email
            </Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="nama@kedaidelusious.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              className="h-12 rounded-xl border-border bg-secondary/60 px-3.5 text-base focus-visible:bg-card"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label
              htmlFor="password"
              className="text-sm font-medium text-foreground"
            >
              Kata Sandi
            </Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                className="h-12 rounded-xl border-border bg-secondary/60 pr-12 pl-3.5 text-base focus-visible:bg-card"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
            >
              {errorMessage}
            </div>
          ) : null}

          <Button
            type="submit"
            disabled={submitting}
            className="h-12 w-full rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 text-base font-semibold text-white shadow-[0_8px_20px_-8px_rgba(13,148,136,0.65)] hover:from-teal-700 hover:to-teal-600 dark:from-teal-500 dark:to-cyan-500 dark:text-slate-950 dark:hover:from-teal-400 dark:hover:to-cyan-400"
          >
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Memeriksa akun...
              </>
            ) : (
              "Masuk ke Kasir"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

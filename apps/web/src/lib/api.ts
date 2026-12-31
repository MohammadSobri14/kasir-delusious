import { createClient } from "./supabase";
import type { ApiEnvelope } from "@/types/api";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"
).replace(/\/+$/, "");

function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (API_URL.endsWith("/api/v1") && normalizedPath.startsWith("/api/v1/")) {
    return `${API_URL}${normalizedPath.slice("/api/v1".length)}`;
  }
  return `${API_URL}${normalizedPath}`;
}

const ERROR_MESSAGES_ID: Record<string, string> = {
  UNAUTHORIZED: "Silakan masuk terlebih dahulu untuk melanjutkan.",
  INVALID_TOKEN: "Sesi login sudah berakhir. Silakan masuk kembali.",
  USER_NOT_REGISTERED:
    "Akun ini belum terdaftar di sistem warung atau sedang dinonaktifkan.",
  FORBIDDEN: "Menu atau tindakan ini khusus untuk Pemilik (Owner).",
  VALIDATION_ERROR: "Periksa kembali data yang diisi — ada kolom yang belum sesuai.",
  NOT_FOUND: "Data yang dicari tidak ditemukan.",
  INSUFFICIENT_STOCK: "Stok barang tidak mencukupi untuk transaksi ini.",
  IDEMPOTENCY_CONFLICT:
    "Transaksi ini sedang atau sudah diproses. Cek riwayat agar tidak ganda.",
  CASHIER_NOT_OPEN:
    "Kasir hari ini belum dibuka. Input modal awal laci dulu di menu Kasir Harian.",
  DB_DOWN: "Database sedang sibuk. Tunggu sebentar lalu coba lagi.",
  INTERNAL_ERROR: "Terjadi gangguan di server. Silakan coba beberapa saat lagi.",
  NETWORK_ERROR:
    "Koneksi terputus — pastikan internet aktif lalu coba kembali.",
};

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function mapApiErrorMessage(code?: string, serverMessage?: string): string {
  if (serverMessage && serverMessage.trim().length > 0) {
    return serverMessage;
  }
  if (code && ERROR_MESSAGES_ID[code]) {
    return ERROR_MESSAGES_ID[code];
  }
  return ERROR_MESSAGES_ID.INTERNAL_ERROR;
}

export function createIdempotencyKey(): string {
  return crypto.randomUUID();
}

export interface ApiFetchOptions extends RequestInit {
  idempotent?: boolean;
  idempotencyKey?: string;
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { idempotent = false, idempotencyKey, ...fetchOptions } = options;

  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers = new Headers(fetchOptions.headers);
  if (!headers.has("Content-Type") && fetchOptions.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (idempotencyKey) {
    headers.set("X-Idempotency-Key", idempotencyKey);
  } else if (idempotent && !headers.has("X-Idempotency-Key")) {
    headers.set("X-Idempotency-Key", createIdempotencyKey());
  }

  let res: Response;
  try {
    res = await fetch(buildApiUrl(path), {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", ERROR_MESSAGES_ID.NETWORK_ERROR, 0);
  }

  let json: ApiEnvelope<T> | null = null;
  try {
    json = (await res.json()) as ApiEnvelope<T>;
  } catch {
    throw new ApiError(
      "INTERNAL_ERROR",
      ERROR_MESSAGES_ID.INTERNAL_ERROR,
      res.status,
    );
  }

  if (!res.ok || !json.success) {
    const code = json?.error?.code ?? "INTERNAL_ERROR";
    const message = mapApiErrorMessage(code, json?.error?.message);
    throw new ApiError(code, message, res.status);
  }

  return json.data as T;
}

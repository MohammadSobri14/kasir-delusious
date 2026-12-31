import { createClient } from "./supabase";

const API_URL = process.env.NEXT_PUBLIC_API_URL!;

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  idempotent = false,
): Promise<T> {
  const supabase = createClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (idempotent && !headers.has("X-Idempotency-Key")) {
    headers.set("X-Idempotency-Key", crypto.randomUUID());
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  const json = await res.json();

  if (!res.ok || !json.success) {
    throw new Error(
      json?.error?.message ?? "Terjadi kesalahan saat menghubungi server.",
    );
  }
  return json.data as T;
}

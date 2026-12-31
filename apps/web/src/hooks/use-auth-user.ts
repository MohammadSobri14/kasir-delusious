"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { createClient } from "@/lib/supabase";
import type { AuthUser } from "@/types/api";

export function useAuthUser() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const query = useQuery<AuthUser>({
    queryKey: ["auth", "me"],
    queryFn: () => apiFetch<AuthUser>("/api/v1/me"),
    retry: false,
    staleTime: 5 * 60_000,
  });

  const signOut = React.useCallback(async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    queryClient.clear();
    router.replace("/login");
    router.refresh();
  }, [queryClient, router]);

  return {
    user: query.data ?? null,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    signOut,
  };
}

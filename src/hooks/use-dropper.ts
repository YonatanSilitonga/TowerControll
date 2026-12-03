"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, post, del } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import type {
  DropperDilayaniPage,
  DropperEntry,
  DropperInputPayload,
} from "@/types/dropper";

export function useDropperDilayani(tanggal: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["dropper-dilayani", tanggal],
    queryFn: () =>
      get<DropperDilayaniPage>("/dashboard/dropper-dilayani", {
        token,
        query: { tanggal },
      }),
    enabled: !!token && !!tanggal,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useDropperEntries(tanggal: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["dropper-entries", tanggal],
    queryFn: () =>
      get<DropperEntry[]>("/dropper/entries", {
        token,
        query: { tanggal },
      }),
    enabled: !!token,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });
}

export function useInputDropper() {
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: DropperInputPayload) =>
      post<{ count: number; ids: number[] }>("/dropper/input", payload, { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dropper-entries"] });
      queryClient.invalidateQueries({ queryKey: ["dropper-dilayani"] });
      queryClient.invalidateQueries({ queryKey: ["muatan-summary"] });
    },
  });
}

export function useDeleteDropperEntry() {
  const token = useAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) =>
      del<{ id: number; deleted: boolean }>(`/dropper/entries/${id}`, { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dropper-entries"] });
      queryClient.invalidateQueries({ queryKey: ["dropper-dilayani"] });
      queryClient.invalidateQueries({ queryKey: ["muatan-summary"] });
    },
  });
}

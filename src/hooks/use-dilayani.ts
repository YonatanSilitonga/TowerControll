"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import type { DilayaniDetail, DilayaniPage } from "@/types/dilayani";

export function useImplanDilayani(tanggal: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["implan-dilayani", tanggal],
    queryFn: () =>
      get<DilayaniPage>("/dashboard/implan-dilayani", {
        token,
        query: { tanggal },
      }),
    enabled: !!token && !!tanggal,
    staleTime: 15_000,
    refetchInterval: 30_000,
    refetchOnWindowFocus: false,
  });
}

export function useImplanDilayaniDetail(id: number | null, tanggal: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["implan-dilayani-detail", id, tanggal],
    queryFn: () =>
      get<DilayaniDetail>(`/dashboard/implan-dilayani/${id}`, {
        token,
        query: { tanggal },
      }),
    enabled: !!token && id != null && !!tanggal,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

export function useSellerDilayani(params: {
  tanggal?: string;
  from?: string;
  to?: string;
}) {
  const token = useAuthStore((s) => s.token);
  const { tanggal, from, to } = params;
  return useQuery({
    queryKey: ["seller-dilayani", tanggal ?? "", from ?? "", to ?? ""],
    queryFn: () =>
      get<DilayaniPage>("/dashboard/seller-dilayani", {
        token,
        query: { tanggal, from, to },
      }),
    enabled: !!token && (!!tanggal || (!!from && !!to)),
    staleTime: 15_000,
    refetchInterval: tanggal ? 30_000 : false,
    refetchOnWindowFocus: false,
  });
}

export function useSellerDilayaniDetail(key: string | null, tanggal: string) {
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: ["seller-dilayani-detail", key, tanggal],
    queryFn: () =>
      get<DilayaniDetail>("/dashboard/seller-dilayani/detail", {
        token,
        query: { key: key ?? "", tanggal },
      }),
    enabled: !!token && !!key && !!tanggal,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

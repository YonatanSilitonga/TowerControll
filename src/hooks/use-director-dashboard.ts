"use client";

import { useAnalyticsImplants } from "@/hooks/use-analytics";
import { useDashboardSummary } from "@/hooks/use-dashboard";
import {
  useImplanDilayani,
  useSellerDilayani,
} from "@/hooks/use-dilayani";
import { useDropperDilayani } from "@/hooks/use-dropper";
import { useMuatanSummary } from "@/hooks/use-muatan";
import { addDays } from "@/lib/day-category";
import type { MuatanRitSummary } from "@/types/muatan";

function sumRits(
  rits: MuatanRitSummary[] | undefined,
  pick: (rit: MuatanRitSummary) => number
): number {
  return (rits ?? []).reduce((total, rit) => total + pick(rit), 0);
}

export function useDirectorDashboard(tanggal: string) {
  const selectedDate = tanggal;
  const previousDate = addDays(selectedDate, -1);

  const summary = useDashboardSummary(30_000);
  const implantsQuery = useAnalyticsImplants(selectedDate, selectedDate);
  const muatanQuery = useMuatanSummary(selectedDate);
  const muatanPreviousQuery = useMuatanSummary(previousDate);
  const implanQuery = useImplanDilayani(selectedDate);
  const implanPreviousQuery = useImplanDilayani(previousDate);
  const sellerQuery = useSellerDilayani({ tanggal: selectedDate });
  const dropperQuery = useDropperDilayani(selectedDate);

  const sellers = sellerQuery.data?.items ?? [];
  const implants = implantsQuery.data ?? [];
  const dropperItems = dropperQuery.data?.items ?? [];

  const muatanRits = muatanQuery.data?.rits ?? [];
  const implanRits = implanQuery.data?.rits ?? [];
  const implanMuatan = sumRits(muatanRits, (rit) => rit.implan_awb);
  const pickupMuatan = sumRits(muatanRits, (rit) => rit.driver_pickup_awb);
  const dropperMuatan = sumRits(muatanRits, (rit) => rit.dropper_awb);
  const dropperHv = sumRits(muatanRits, (rit) => rit.dropper_hv);
  const dropperEntries = sumRits(muatanRits, (rit) => rit.dropper_entries);
  const dropperPrevious = sumRits(
    muatanPreviousQuery.data?.rits,
    (rit) => rit.dropper_awb
  );
  const dropperRits = muatanRits.map((rit) => ({
    ritase_ke: rit.ritase_ke,
    awb: rit.dropper_awb,
    hv: rit.dropper_hv,
    entries: rit.dropper_entries,
  }));
  const totalMuatan = muatanQuery.data?.total_awb ?? 0;
  const totalMuatanPrevious = muatanPreviousQuery.data?.total_awb ?? 0;
  const implanTotal = implanQuery.data?.total_awb ?? 0;
  const implanPreviousTotal = implanPreviousQuery.data?.total_awb ?? 0;
  const sellerAWB = sellerQuery.data?.total_awb ?? 0;
  const outgoingKoli = muatanQuery.data?.total_outgoing_koli ?? 0;
  const outgoingEcer = muatanQuery.data?.total_outgoing_ecer ?? 0;
  const outgoingHv = muatanQuery.data?.total_outgoing_hv ?? 0;
  const outgoingGroups = muatanQuery.data?.total_outgoing_groups ?? 0;

  const error =
    summary.error?.message ??
    implantsQuery.error?.message ??
    muatanQuery.error?.message ??
    implanQuery.error?.message ??
    sellerQuery.error?.message ??
    dropperQuery.error?.message ??
    null;

  const refetch = () => {
    void summary.refetch();
    void implantsQuery.refetch();
    void muatanQuery.refetch();
    void muatanPreviousQuery.refetch();
    void implanQuery.refetch();
    void implanPreviousQuery.refetch();
    void sellerQuery.refetch();
    void dropperQuery.refetch();
  };

  return {
    selectedDate,
    previousDate,
    summary: summary.data,
    sellers,
    implants,
    dropperItems,
    implanRits,
    dropperRits,
    totalMuatan,
    totalMuatanPrevious,
    implanTotal,
    implanPreviousTotal,
    implanMuatan,
    pickupMuatan,
    dropperMuatan,
    dropperHv,
    dropperEntries,
    dropperPrevious,
    sellerAWB,
    outgoingKoli,
    outgoingEcer,
    outgoingHv,
    outgoingGroups,
    uniqueSellers: sellers.length,
    loading: {
      summary: summary.isLoading,
      sellers: sellerQuery.isLoading,
      implants: implantsQuery.isLoading,
      muatan: muatanQuery.isLoading,
      implan: implanQuery.isLoading,
      dropper: dropperQuery.isLoading,
    },
    isLoading:
      summary.isLoading ||
      implantsQuery.isLoading ||
      muatanQuery.isLoading ||
      implanQuery.isLoading ||
      sellerQuery.isLoading ||
      dropperQuery.isLoading,
    error,
    refetch,
  };
}

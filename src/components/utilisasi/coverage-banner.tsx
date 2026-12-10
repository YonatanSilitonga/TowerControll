"use client";

import { AlertBanner } from "@/components/ui/alert-banner";
import { formatNumber } from "@/lib/utils";
import type { UtilisasiCoverage } from "@/types/utilisasi";

export function CoverageBanner({
  coverage,
  emptyMessage,
}: {
  coverage: UtilisasiCoverage;
  emptyMessage?: string;
}) {
  if (coverage.total_trips === 0) {
    return (
      <AlertBanner
        type="info"
        message={emptyMessage ?? "Belum ada ritase outgoing pada rentang tanggal ini."}
      />
    );
  }

  const koliPct = Math.round(coverage.koli_pct);
  const awbPct = Math.round(coverage.awb_pct);

  if (koliPct >= 80 && awbPct >= 80) {
    return (
      <AlertBanner
        type="success"
        message={`Coverage data muatan baik: ${formatNumber(coverage.trips_with_koli)}/${formatNumber(
          coverage.total_trips
        )} ritase punya data koli (${koliPct}%).`}
      />
    );
  }

  return null;
}

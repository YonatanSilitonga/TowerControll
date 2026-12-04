"use client";

import Link from "next/link";
import { ArrowUpRight, Gauge, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { InfoTip } from "@/components/ui/info-tip";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useDailyEffectiveness } from "@/hooks/use-utilisasi";
import {
  formatDayLabel,
  formatPct,
  STATUS_LABEL,
  STATUS_TONE,
} from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";

const STATUS_ORDER = ["under", "optimal", "over"] as const;

function progressTone(pct: number | null | undefined): string {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return "bg-slate-300";
  if (pct < 40) return "bg-rose-500";
  if (pct > 100) return "bg-amber-500";
  return "bg-emerald-500";
}

export function FleetEffectivenessCard({ selectedDate }: { selectedDate: string }) {
  const { data, isLoading, isError, error, refetch } = useDailyEffectiveness(selectedDate);
  const groups = {
    under: data?.vehicles.filter((vehicle) => vehicle.status === "under") ?? [],
    optimal: data?.vehicles.filter((vehicle) => vehicle.status === "optimal") ?? [],
    over: data?.vehicles.filter((vehicle) => vehicle.status === "over") ?? [],
  };

  return (
    <Card className="rounded-xl border-slate-200 shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-3.5 pb-2 pt-3.5">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
            <Gauge className="h-4 w-4 text-indigo-600" />
            Efektivitas Armada
            <InfoTip
              text="Ringkasan keterisian per kendaraan pada tanggal terpilih. Satu kendaraan dihitung sekali berdasarkan rata-rata ritase berdata hari itu. Kendaraan tanpa muatan tidak dihitung."
              align="right"
            />
          </CardTitle>
          <p className="mt-0.5 truncate text-[10px] text-slate-500">
            Ringkasan harian · {formatDayLabel(selectedDate)}
          </p>
        </div>
        <Link
          href="/efektivitas-armada"
          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 transition-colors hover:bg-slate-50"
        >
          Lihat detail
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </CardHeader>

      <CardContent className="px-3.5 pb-3.5 pt-0">
        {isLoading ? (
          <div className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <Skeleton className="h-[104px] rounded-lg" />
              <div className="grid grid-cols-3 gap-2">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-[104px] rounded-lg" />
                ))}
              </div>
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-[150px] rounded-lg" />
              ))}
            </div>
          </div>
        ) : isError ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11px] text-rose-700">
            <p className="min-w-0 flex-1">
              Gagal memuat efektivitas armada:{" "}
              <span className="font-semibold">
                {error instanceof Error ? error.message : "terjadi kesalahan"}
              </span>
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-white px-2 text-[10px] font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RefreshCw className="h-3 w-3" />
              Coba lagi
            </button>
          </div>
        ) : !data || data.vehicles.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-1 py-8 text-center">
            <p className="text-[11px] font-medium text-slate-500">
              Belum ada kendaraan bermuatan pada tanggal ini.
            </p>
            <p className="text-[9px] text-slate-400">
              Kendaraan tanpa muatan tidak dihitung.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Rata-rata utilisasi
                </p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-3xl font-bold tabular-nums tracking-tight text-slate-900">
                    {formatPct(data.overall_pct)}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    dari kapasitas
                  </span>
                </div>
                <Progress
                  value={Math.min(100, Math.max(0, data.overall_pct ?? 0))}
                  className="mt-2 h-1.5 bg-slate-200"
                  indicatorClassName={progressTone(data.overall_pct)}
                />
                <p className="mt-2 text-[10px] leading-relaxed text-slate-500">
                  <span className="font-semibold text-slate-700">
                    {formatNumber(data.vehicles_with_data)}
                  </span>{" "}
                  kendaraan berdata ·{" "}
                  <span className="font-semibold text-slate-700">
                    {formatNumber(data.trips_with_data)}
                  </span>{" "}
                  ritase berdata
                </p>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {STATUS_ORDER.map((status) => (
                  <div
                    key={status}
                    className={cn(
                      "min-w-0 rounded-lg px-2 py-2 ring-1 sm:px-2.5",
                      STATUS_TONE[status]
                    )}
                  >
                    <p className="truncate text-[9px] font-bold uppercase tracking-wider">
                      {STATUS_LABEL[status]}
                    </p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums sm:text-xl">
                      {formatNumber(data.status_count[status] ?? 0)}
                    </p>
                    <p className="truncate text-[9px] opacity-70">kendaraan</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-2 md:grid-cols-3">
              {STATUS_ORDER.map((status) => {
                const items = groups[status];
                return (
                  <div
                    key={status}
                    className="overflow-hidden rounded-lg border border-slate-200"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-2.5 py-1.5">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[9px] font-bold uppercase ring-1",
                          STATUS_TONE[status]
                        )}
                      >
                        {STATUS_LABEL[status]}
                      </span>
                      <span className="text-[9px] text-slate-400">
                        {formatNumber(items.length)} kendaraan
                      </span>
                    </div>
                    {items.length === 0 ? (
                      <p className="px-2.5 py-4 text-center text-[10px] text-slate-400">
                        Tidak ada kendaraan
                      </p>
                    ) : (
                      <div className="max-h-[190px] overflow-y-auto p-1">
                        {items.map((vehicle) => (
                          <div
                            key={vehicle.id_kendaraan}
                            className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-50"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-mono text-[11px] font-semibold text-slate-800">
                                {vehicle.plat_nomor || "-"}
                              </p>
                              <p className="truncate text-[9px] text-slate-400">
                                {vehicle.jenis_kendaraan || "—"} ·{" "}
                                {formatNumber(vehicle.trips_with_data)} ritase
                              </p>
                            </div>
                            <p className="shrink-0 text-[11px] font-bold tabular-nums text-slate-800">
                              {formatPct(vehicle.pct)}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

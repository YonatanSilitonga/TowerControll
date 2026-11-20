"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Loader2,
  PackageCheck,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDropperDilayani } from "@/hooks/use-dropper";
import { formatDayLabel, todayWIB } from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";
import type { DropperDilayaniRit } from "@/types/dropper";

function emptyRit(ritaseKe: number): DropperDilayaniRit {
  return { ritase_ke: ritaseKe, awb: 0, hv: 0, entries: 0 };
}

function SummaryCard({
  label,
  awb,
  hv,
  entries,
  accent,
}: {
  label: string;
  awb: number;
  hv: number;
  entries: number;
  accent?: boolean;
}) {
  return (
    <Card
      className={cn(
        "rounded-xl border-slate-200/80 shadow-xs",
        accent && "border-[#0c1e3a]/15 bg-[#0c1e3a] text-white"
      )}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "text-[11px] font-bold uppercase tracking-wider",
              accent ? "text-white/60" : "text-slate-400"
            )}
          >
            {label}
          </p>
          <Truck
            className={cn("h-4 w-4", accent ? "text-white/40" : "text-slate-300")}
          />
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span
            className={cn(
              "text-2xl font-black tabular-nums",
              accent ? "text-white" : "text-slate-900"
            )}
          >
            {formatNumber(awb)}
          </span>
          <span
            className={cn(
              "text-xs font-semibold",
              accent ? "text-white/60" : "text-slate-500"
            )}
          >
            AWB
          </span>
        </div>
        <p className={cn("mt-1 text-[11px]", accent ? "text-white/60" : "text-slate-500")}>
          {formatNumber(hv)} HV · {formatNumber(entries)} input
        </p>
        <p
          className={cn(
            "mt-1 text-[11px] font-semibold",
            accent ? "text-white/80" : "text-slate-700"
          )}
        >
          Total gabungan: {formatNumber(awb + hv)}
        </p>
      </CardContent>
    </Card>
  );
}

export function DropperReport() {
  const [tanggal, setTanggal] = useState(todayWIB);
  const [q, setQ] = useState("");
  const today = todayWIB();
  const query = useDropperDilayani(tanggal);

  const page = query.data;
  const items = page?.items ?? [];

  const rits = useMemo(() => {
    const byRit = new Map((page?.rits ?? []).map((rit) => [rit.ritase_ke, rit]));
    return [1, 2, 3].map((rit) => byRit.get(rit) ?? emptyRit(rit));
  }, [page?.rits]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      [item.nama, item.kode].some((value) =>
        String(value).toLowerCase().includes(needle)
      )
    );
  }, [items, q]);

  return (
    <div className="flex flex-col gap-4 pb-16">
      <PageHeader
        title="Muatan Dropper"
        description="Rekap AWB dan HV dropper yang diinput Tower Control pada tanggal terpilih."
        crumbs={[
          { label: "Business Insight", href: "/" },
          { label: "Muatan Dropper" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                type="date"
                value={tanggal}
                max={today}
                onChange={(event) => setTanggal(event.target.value || today)}
                className="h-9 w-[150px] pl-8"
                aria-label="Tanggal laporan muatan dropper"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
            >
              {query.isFetching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Muat ulang
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <SummaryCard
          label="Total AWB"
          awb={page?.total_awb ?? 0}
          hv={page?.total_hv ?? 0}
          entries={page?.total_entries ?? 0}
          accent
        />
        {rits.map((rit) => (
          <SummaryCard
            key={rit.ritase_ke}
            label={`Rit ${rit.ritase_ke}`}
            awb={rit.awb}
            hv={rit.hv}
            entries={rit.entries}
          />
        ))}
      </div>

      <Card className="overflow-hidden rounded-xl border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-2 px-3.5 pb-2 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <PackageCheck className="h-4 w-4 text-slate-500" />
              Daftar Seller Dropper
            </CardTitle>
            <p className="mt-0.5 text-[10px] text-slate-500">
              {formatDayLabel(tanggal)} · {formatNumber(items.length)} seller
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Cari seller dropper..."
              className="h-9 pl-8"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {query.isLoading ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : query.error ? (
            <div className="px-4 py-10 text-center text-[12px] text-rose-600">
              Gagal memuat data: {query.error.message}
            </div>
          ) : filtered.length === 0 ? (
            <div className="px-4 py-12 text-center text-[12px] text-slate-400">
              {items.length === 0
                ? "Belum ada input dropper pada tanggal ini."
                : "Tidak ada hasil yang cocok dengan pencarian."}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              <div className="hidden grid-cols-[36px_minmax(0,1fr)_100px_90px_80px] gap-2 bg-slate-50/70 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:grid">
                <span>#</span>
                <span>Seller</span>
                <span className="text-right">AWB</span>
                <span className="text-right">HV</span>
                <span className="text-right">Input</span>
              </div>
              {filtered.map((item, index) => (
                <div
                  key={`${item.id}-${item.kode}`}
                  className="grid grid-cols-[36px_minmax(0,1fr)_90px] items-center gap-2 px-3 py-2.5 sm:grid-cols-[36px_minmax(0,1fr)_100px_90px_80px]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-slate-800">
                      {item.nama || item.kode || "-"}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {item.kode || "—"} · {formatNumber(item.hv)} HV ·{" "}
                      {formatNumber(item.entries)} input
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold tabular-nums text-slate-900">
                      {formatNumber(item.awb)}
                    </p>
                    <p className="text-[9px] text-slate-400">AWB</p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-xs font-semibold tabular-nums text-slate-700">
                      {formatNumber(item.hv)}
                    </p>
                    <p className="text-[9px] text-slate-400">HV</p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-xs font-semibold tabular-nums text-slate-700">
                      {formatNumber(item.entries)}
                    </p>
                    <p className="text-[9px] text-slate-400">input</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

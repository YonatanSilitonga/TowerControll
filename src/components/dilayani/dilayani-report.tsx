"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useImplanDilayani,
  useImplanDilayaniDetail,
  useSellerDilayani,
  useSellerDilayaniDetail,
} from "@/hooks/use-dilayani";
import { formatDayLabel, todayWIB } from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";
import type { DilayaniDetail, DilayaniItem, DilayaniRit } from "@/types/dilayani";

type Mode = "implan" | "seller";

const META: Record<
  Mode,
  { title: string; description: string; icon: typeof MapPin; unitLabel: string }
> = {
  implan: {
    title: "Implan Dilayani",
    description:
      "Rekap AWB yang dicatat kapten untuk setiap implant pada rit 1–3. Klik baris untuk melihat detail harian dan rata-rata.",
    icon: MapPin,
    unitLabel: "implant",
  },
  seller: {
    title: "Seller Dilayani",
    description:
      "Rekap AWB pickup seller (dedup sesi 30 menit). Klik baris untuk melihat detail harian dan rata-rata sampai tanggal terakhir.",
    icon: Store,
    unitLabel: "seller",
  },
};

function emptyRit(ritaseKe: number): DilayaniRit {
  return { ritase_ke: ritaseKe, awb: 0, total_muatan: 0 };
}

function SummaryCard({
  label,
  awb,
  totalMuatan,
  accent,
}: {
  label: string;
  awb: number;
  totalMuatan: number;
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
        <p
          className={cn(
            "text-[11px] font-bold uppercase tracking-wider",
            accent ? "text-white/60" : "text-slate-400"
          )}
        >
          {label}
        </p>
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
          {formatNumber(totalMuatan)} AWB total muatan
        </p>
      </CardContent>
    </Card>
  );
}

function DetailStat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{value}</p>
      <p className="text-[10px] text-slate-500">{hint}</p>
    </div>
  );
}

function DetailPanel({
  mode,
  detail,
  loading,
  onClose,
}: {
  mode: Mode;
  detail?: DilayaniDetail;
  loading: boolean;
  onClose: () => void;
}) {
  const rits = useMemo(() => {
    const byRit = new Map((detail?.rits ?? []).map((rit) => [rit.ritase_ke, rit]));
    return [1, 2, 3].map((rit) => byRit.get(rit) ?? emptyRit(rit));
  }, [detail?.rits]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-4 shadow-xl sm:rounded-2xl sm:p-5"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Detail dilayani"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
              {mode === "implan" ? "Detail Implant" : "Detail Seller"}
            </p>
            <h2 className="mt-1 truncate text-lg font-bold text-slate-900">
              {detail?.nama || "Memuat..."}
            </h2>
            <p className="text-[11px] text-slate-500">
              {[detail?.kode, detail?.kota].filter(Boolean).join(" · ") || "—"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-500 hover:bg-slate-50"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading || !detail ? (
          <div className="mt-4 space-y-2">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        ) : (
          <>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <DetailStat
                label="AWB Tanggal"
                value={formatNumber(detail.total_awb_tanggal)}
                hint={formatDayLabel(detail.tanggal)}
              />
              <DetailStat
                label="Rata-rata Harian"
                value={formatNumber(detail.rata_rata_harian, 1)}
                hint={`${formatNumber(detail.hari_tercatat)} hari tercatat`}
              />
              <DetailStat
                label="Sampai"
                value={detail.tanggal_terakhir ? formatDayLabel(detail.tanggal_terakhir) : "—"}
                hint="tanggal terakhir"
              />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2">
              {rits.map((rit) => (
                <div
                  key={rit.ritase_ke}
                  className="rounded-lg border border-slate-100 px-3 py-2"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Rit {rit.ritase_ke}
                  </p>
                  <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">
                    {formatNumber(rit.awb)}
                  </p>
                  <p className="text-[10px] text-slate-500">AWB</p>
                </div>
              ))}
            </div>

            <p className="mt-4 rounded-md bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-500">
              Rata-rata dihitung dari total AWB dibagi jumlah hari tercatat sampai tanggal
              terakhir. Angka ini dibekukan agar tidak berubah saat tanggal laporan diganti.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function DilayaniReport({ mode }: { mode: Mode }) {
  const [tanggal, setTanggal] = useState(todayWIB);
  const [q, setQ] = useState("");
  const [selectedID, setSelectedID] = useState<number | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const implanQuery = useImplanDilayani(mode === "implan" ? tanggal : "");
  const sellerQuery = useSellerDilayani(mode === "seller" ? { tanggal } : {});
  const implanDetail = useImplanDilayaniDetail(
    mode === "implan" ? selectedID : null,
    tanggal
  );
  const sellerDetail = useSellerDilayaniDetail(
    mode === "seller" ? selectedKey : null,
    tanggal
  );

  const query = mode === "implan" ? implanQuery : sellerQuery;
  const page = query.data;
  const items = page?.items ?? [];
  const meta = META[mode];
  const Icon = meta.icon;
  const selected = mode === "implan" ? selectedID != null : selectedKey != null;
  const detail = mode === "implan" ? implanDetail.data : sellerDetail.data;

  const rits = useMemo(() => {
    const byRit = new Map((page?.rits ?? []).map((rit) => [rit.ritase_ke, rit]));
    return [1, 2, 3].map((rit) => byRit.get(rit) ?? emptyRit(rit));
  }, [page?.rits]);

  const totalAWB = page?.total_awb ?? 0;
  const totalMuatan = rits.reduce((total, rit) => total + rit.total_muatan, 0);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((item) =>
      [item.nama, item.kode, item.kota, item.key]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(needle))
    );
  }, [items, q]);

  const openDetail = (item: DilayaniItem) => {
    if (mode === "implan") {
      setSelectedID(item.id);
      setSelectedKey(null);
      return;
    }
    setSelectedKey(item.key ?? String(item.id));
    setSelectedID(null);
  };

  const closeDetail = () => {
    setSelectedID(null);
    setSelectedKey(null);
  };

  return (
    <div className="flex flex-col gap-4 pb-16">
      <PageHeader
        title={meta.title}
        description={meta.description}
        crumbs={[
          { label: "Business Insight", href: "/" },
          { label: meta.title },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                type="date"
                value={tanggal}
                onChange={(event) => setTanggal(event.target.value || todayWIB())}
                className="h-9 w-[150px] pl-8"
                aria-label="Tanggal laporan"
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
          awb={totalAWB}
          totalMuatan={totalMuatan}
          accent
        />
        {rits.map((rit) => (
          <SummaryCard
            key={rit.ritase_ke}
            label={`Rit ${rit.ritase_ke}`}
            awb={rit.awb}
            totalMuatan={rit.total_muatan}
          />
        ))}
      </div>

      <Card className="overflow-hidden rounded-xl border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-2 px-3.5 pb-2 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Icon className="h-4 w-4 text-slate-500" />
              Daftar {meta.unitLabel}
            </CardTitle>
            <p className="mt-0.5 text-[10px] text-slate-500">
              {formatDayLabel(tanggal)} · {formatNumber(items.length)} {meta.unitLabel}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder={`Cari ${meta.unitLabel}...`}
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
                ? `Belum ada ${meta.unitLabel} yang dilayani pada tanggal ini.`
                : "Tidak ada hasil yang cocok dengan pencarian."}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              <div className="hidden grid-cols-[36px_minmax(0,1fr)_100px_100px] gap-2 bg-slate-50/70 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 sm:grid">
                <span>#</span>
                <span>{mode === "implan" ? "Implant" : "Seller"}</span>
                <span className="text-right">AWB</span>
                <span className="text-right">
                  {mode === "implan" ? "Entri" : "Kunjungan"}
                </span>
              </div>
              {filtered.map((item, index) => (
                <button
                  key={mode === "implan" ? item.id : item.key ?? item.id}
                  type="button"
                  onClick={() => openDetail(item)}
                  className="grid w-full grid-cols-[36px_minmax(0,1fr)_90px] items-center gap-2 px-3 py-2.5 text-left transition-colors hover:bg-slate-50 sm:grid-cols-[36px_minmax(0,1fr)_100px_100px]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold text-slate-500">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-semibold text-slate-800">
                      {item.nama || item.kode || "-"}
                    </p>
                    <p className="truncate text-[10px] text-slate-500">
                      {[item.kode, item.kota].filter(Boolean).join(" · ") || "—"}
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
                      {formatNumber(mode === "implan" ? item.entries ?? 0 : item.kunjungan)}
                    </p>
                    <p className="text-[9px] text-slate-400">
                      {mode === "implan" ? "entri" : "kunjungan"}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selected && (
        <DetailPanel
          mode={mode}
          detail={detail}
          loading={mode === "implan" ? implanDetail.isLoading : sellerDetail.isLoading}
          onClose={closeDetail}
        />
      )}
    </div>
  );
}

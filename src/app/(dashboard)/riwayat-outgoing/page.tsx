"use client";

import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Inbox,
  PackageCheck,
  RefreshCw,
  Search,
  Truck,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DateFilterActions } from "@/components/ui/date-toolbar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useGudangRiwayatOutgoing,
  type GudangRiwayatOutgoingGrup,
  type GudangRiwayatOutgoingMuatan,
  type GudangRiwayatOutgoingRit,
} from "@/hooks/use-gudang-muatan";
import { getFullPhotoUrl } from "@/lib/constants";
import { todayWIB } from "@/lib/day-category";
import { cn, formatDateTime, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

const EMPTY_RINGKASAN = {
  total_rit: 0,
  belum: 0,
  sebagian: 0,
  lengkap: 0,
  total_input_koli: 0,
  total_diambil_koli: 0,
  total_sisa_koli: 0,
};

function statusMeta(status: string) {
  switch (status) {
    case "lengkap":
      return {
        label: "Lengkap",
        className: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    case "sebagian":
      return {
        label: "Sebagian",
        className: "border-amber-200 bg-amber-50 text-amber-700",
      };
    default:
      return {
        label: "Belum dikonfirmasi",
        className: "border-slate-200 bg-slate-50 text-slate-600",
      };
  }
}

function StatusPill({ status }: { status: string }) {
  const meta = statusMeta(status);
  return (
    <Badge
      variant="outline"
      className={cn("rounded-md px-2 py-0.5 text-[10px] font-semibold", meta.className)}
    >
      {meta.label}
    </Badge>
  );
}

function muatanDetail(m: GudangRiwayatOutgoingMuatan) {
  const parts = [
    `${formatNumber(m.awb)} AWB`,
    `${formatNumber(m.ecer)} ecer`,
  ];
  if (m.hv > 0) parts.push(`${formatNumber(m.hv)} HV`);
  return parts.join(" · ");
}

function QtyBox({
  label,
  value,
  detail,
  tone = "slate",
}: {
  label: string;
  value: number;
  detail: string;
  tone?: "slate" | "emerald" | "amber" | "rose";
}) {
  const tones = {
    slate: "border-slate-200 bg-white text-slate-800",
    emerald: "border-emerald-100 bg-emerald-50/60 text-emerald-800",
    amber: "border-amber-100 bg-amber-50/60 text-amber-800",
    rose: "border-rose-100 bg-rose-50/60 text-rose-800",
  };
  return (
    <div className={cn("min-w-0 rounded-lg border px-3 py-2", tones[tone])}>
      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-60">{label}</p>
      <p className="mt-0.5 text-sm font-bold tabular-nums">{formatNumber(value)} koli</p>
      <p className="mt-0.5 truncate text-[10px] opacity-70">{detail}</p>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  hint,
  tone = "slate",
}: {
  label: string;
  value: number;
  hint: string;
  tone?: "slate" | "amber" | "emerald";
}) {
  const tones = {
    slate: "text-[#0c1e3a]",
    amber: "text-amber-700",
    emerald: "text-emerald-700",
  };
  return (
    <Card className="rounded-xl border-slate-200 shadow-sm">
      <CardContent className="p-4">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          {label}
        </p>
        <p className={cn("mt-1 text-2xl font-bold leading-none tabular-nums", tones[tone])}>
          {formatNumber(value)}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
      </CardContent>
    </Card>
  );
}

function GrupDetail({
  grup,
  driver,
  plat,
}: {
  grup: GudangRiwayatOutgoingGrup;
  driver: string;
  plat: string;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-slate-100 bg-slate-50 px-3 py-2">
        <StatusPill status={grup.status} />
        <span className="ml-auto text-[11px] tabular-nums text-slate-500">
          {formatDateTime(grup.waktu_input)}
        </span>
      </div>

      <div className="grid gap-2 p-3 sm:grid-cols-3">
        <QtyBox
          label="Input koor"
          value={grup.input.koli}
          detail={muatanDetail(grup.input)}
        />
        <QtyBox
          label="Diambil driver"
          value={grup.diambil.koli}
          detail={muatanDetail(grup.diambil)}
          tone="emerald"
        />
        <QtyBox
          label="Sisa"
          value={grup.sisa.koli}
          detail={muatanDetail(grup.sisa)}
          tone={grup.sisa.koli > 0 ? "amber" : "slate"}
        />
      </div>

      <div className="border-t border-slate-100 px-3 py-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
            Konfirmasi pengambilan
          </p>
          <p className="text-[11px] text-slate-500">
            {driver || "Driver"} · {plat || "-"}
          </p>
        </div>

        {grup.konfirmasi.length === 0 ? (
          <p className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Belum ada konfirmasi pengambilan untuk grup ini.
          </p>
        ) : (
          <div className="space-y-2">
            {grup.konfirmasi.map((k) => (
              <div
                key={k.id}
                className="flex flex-col gap-2 rounded-md border border-slate-100 bg-white px-3 py-2 sm:flex-row sm:items-center"
              >
                <Clock3 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="text-xs font-semibold tabular-nums text-slate-700">
                  {formatDateTime(k.waktu)}
                </span>
                <span className="text-xs text-slate-500">
                  {formatNumber(k.jumlah_awb)} AWB · {formatNumber(k.koli)} koli ·{" "}
                  {formatNumber(k.ecer)} ecer
                  {k.hv > 0 ? ` · ${formatNumber(k.hv)} HV` : ""}
                </span>
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  {k.catatan ? (
                    <span className="max-w-[280px] truncate text-[11px] italic text-slate-500" title={k.catatan}>
                      {k.catatan}
                    </span>
                  ) : null}
                  {k.foto_penjemputan_url ? (
                    <a
                      href={getFullPhotoUrl(k.foto_penjemputan_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 hover:text-sky-700"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      Foto
                    </a>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RiwayatOutgoingDetailModal({
  rit,
  onClose,
}: {
  rit: GudangRiwayatOutgoingRit | null;
  onClose: () => void;
}) {
  if (!rit) return null;

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[110] bg-slate-950/50 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-x-0 bottom-0 z-[111] flex max-h-[90dvh] flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl focus:outline-none sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100%-32px)] sm:max-w-4xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-4 py-3 pr-14">
            <div className="min-w-0">
              <Dialog.Title className="flex flex-wrap items-center gap-2 text-sm font-bold text-slate-900">
                <Badge className="rounded-md bg-[#0c1e3a] px-2 py-0.5 text-[10px] font-bold text-white hover:bg-[#0c1e3a]">
                  Rit {rit.ritase_ke}
                </Badge>
                <StatusPill status={rit.status} />
              </Dialog.Title>
              <Dialog.Description className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="h-3.5 w-3.5" />
                  {rit.nama_driver || "Driver"} · {rit.plat_nomor || "-"}
                </span>
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Tutup rincian rit"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>

          <div className="overflow-y-auto p-4">
            <div className="grid gap-2 sm:grid-cols-3">
              <QtyBox
                label="Input koor OG"
                value={rit.input.koli}
                detail={muatanDetail(rit.input)}
              />
              <QtyBox
                label="Diambil driver"
                value={rit.diambil.koli}
                detail={muatanDetail(rit.diambil)}
                tone="emerald"
              />
              <QtyBox
                label="Sisa"
                value={rit.sisa.koli}
                detail={muatanDetail(rit.sisa)}
                tone={rit.sisa.koli > 0 ? "amber" : "slate"}
              />
            </div>

            <div className="mb-3 mt-4 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-700">Rincian per grup</p>
              <p className="text-[11px] text-slate-500">
                {rit.jumlah_grup} grup · {rit.jumlah_konfirmasi} konfirmasi
              </p>
            </div>
            <div className="space-y-3">
              {rit.grup.map((grup) => (
                <GrupDetail
                  key={grup.id_input}
                  grup={grup}
                  driver={rit.nama_driver}
                  plat={rit.plat_nomor}
                />
              ))}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RitRow({
  rit,
  onOpenDetail,
}: {
  rit: GudangRiwayatOutgoingRit;
  onOpenDetail: () => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="rounded-md bg-[#0c1e3a] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0c1e3a]">
              Rit {rit.ritase_ke}
            </Badge>
            <StatusPill status={rit.status} />
            {rit.status_ritase ? (
              <span className="text-[10px] uppercase tracking-wide text-slate-400">
                {rit.status_ritase}
              </span>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5">
              <Truck className="h-4 w-4 text-[#0c1e3a]" />
              <span className="text-sm font-bold tracking-tight text-[#0c1e3a]">
                {rit.nama_driver || "Driver"}
              </span>
              <span className="text-[11px] font-medium text-slate-500">· {rit.plat_nomor || "-"}</span>
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-slate-400">Terakhir</p>
            <p className="text-[11px] tabular-nums text-slate-600">
              {formatDateTime(rit.waktu_terakhir)}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenDetail}
            aria-haspopup="dialog"
            className="h-8 border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            Detail
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid gap-2 border-t border-slate-100 bg-slate-50/60 px-4 py-3 sm:grid-cols-3">
        <QtyBox
          label="Input koor OG"
          value={rit.input.koli}
          detail={muatanDetail(rit.input)}
        />
        <QtyBox
          label="Diambil driver"
          value={rit.diambil.koli}
          detail={muatanDetail(rit.diambil)}
          tone="emerald"
        />
        <QtyBox
          label="Sisa"
          value={rit.sisa.koli}
          detail={muatanDetail(rit.sisa)}
          tone={rit.sisa.koli > 0 ? "amber" : "slate"}
        />
      </div>
    </div>
  );
}

export default function RiwayatOutgoingPage() {
  const role = useAuthStore((s) => s.user?.role);
  const [tanggal, setTanggal] = useState(() => todayWIB());
  const [search, setSearch] = useState("");
  const [selectedRit, setSelectedRit] = useState<GudangRiwayatOutgoingRit | null>(null);
  const maxTanggal = useMemo(() => todayWIB(), []);
  const { data, isLoading, isFetching, isError, refetch } = useGudangRiwayatOutgoing(tanggal);

  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("tanggal");
    if (raw && /^\d{4}-\d{2}-\d{2}$/.test(raw) && raw <= todayWIB()) {
      setTanggal(raw);
    }
  }, []);

  const riwayat = useMemo(() => data?.riwayat ?? [], [data?.riwayat]);
  const ringkasan = data?.ringkasan ?? EMPTY_RINGKASAN;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return riwayat;
    return riwayat.filter((rit) =>
      [
        rit.kode_ritase,
        rit.nama_driver,
        rit.plat_nomor,
        ...rit.koor_names,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [riwayat, search]);

  if (
    role !== "tower_control" &&
    role !== "developer" &&
    role !== "direktur" &&
    role !== "koor_gudang"
  ) {
    return (
      <div className="space-y-6 pb-16">
        <PageHeader
          title="Muatan Outgoing"
          description="Riwayat input koor OG dan konfirmasi pengambilan driver per rit."
        />
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
          <PackageCheck className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-4 text-sm font-semibold text-slate-800">Akses Ditolak</h2>
          <p className="mt-1 text-xs text-slate-500">
            Hanya Tower Control, Developer, Direktur, dan Koor Gudang yang dapat melihat riwayat outgoing.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4 pb-12">
      <PageHeader
        title="Muatan Outgoing"
        description="Rekap input muatan koor OG dan konfirmasi pengambilan driver untuk setiap rit outgoing."
      />

      <Card className="rounded-xl border-slate-200 shadow-sm">
        <CardContent className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari driver, koor, atau kode ritase..."
              className="h-9 pl-8 text-xs"
            />
          </div>
          <DateFilterActions
            value={tanggal}
            onChange={(next) => {
              setTanggal(next);
              setSelectedRit(null);
            }}
            max={maxTanggal}
            onRefresh={() => void refetch()}
            isFetching={isFetching}
            ariaLabel="Pilih tanggal riwayat outgoing"
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Total Rit"
          value={ringkasan.total_rit}
          hint={`${formatNumber(ringkasan.total_input_koli)} koli diinput`}
        />
        <SummaryCard
          label="Belum"
          value={ringkasan.belum}
          hint="Belum ada konfirmasi"
          tone="amber"
        />
        <SummaryCard
          label="Sebagian"
          value={ringkasan.sebagian}
          hint={`${formatNumber(ringkasan.total_diambil_koli)} koli diambil`}
          tone="amber"
        />
        <SummaryCard
          label="Lengkap"
          value={ringkasan.lengkap}
          hint={`Sisa ${formatNumber(ringkasan.total_sisa_koli)} koli`}
          tone="emerald"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-white p-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="mt-3 h-4 w-64" />
              <div className="mt-4 grid grid-cols-3 gap-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-rose-100 bg-rose-50/60 px-6 py-12 text-center">
          <AlertCircle className="h-8 w-8 text-rose-500" />
          <p className="mt-3 text-sm font-semibold text-slate-800">Gagal memuat riwayat outgoing</p>
          <p className="mt-1 text-xs text-slate-500">Periksa koneksi lalu coba lagi.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            className="mt-3 border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba Lagi
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
          <Inbox className="h-8 w-8 text-slate-400" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {search.trim() ? "Tidak ada rit yang cocok" : "Belum ada riwayat outgoing"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {search.trim()
              ? "Coba kata kunci lain atau ubah tanggal."
              : "Input muatan koor OG pada tanggal ini akan muncul di sini."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <p className="text-xs font-semibold text-slate-600">
              {formatNumber(filtered.length)} rit ditampilkan
            </p>
            <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              {formatNumber(ringkasan.total_sisa_koli)} koli belum diambil
            </div>
          </div>
          {filtered.map((rit) => (
            <RitRow
              key={rit.id_ritase}
              rit={rit}
              onOpenDetail={() => setSelectedRit(rit)}
            />
          ))}
        </div>
      )}

      <RiwayatOutgoingDetailModal
        rit={selectedRit}
        onClose={() => setSelectedRit(null)}
      />
    </div>
  );
}

"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ChevronDown,
  Clock,
  Filter,
  MapPin,
  MessageCircle,
  Package,
  Search,
  ShieldAlert,
  Truck,
  X,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateFilterActions } from "@/components/ui/date-toolbar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useRitaseGatewayAlerts,
  type GatewayAlertItem,
  type GatewayAlertKind,
} from "@/hooks/use-ritase-gateway-alerts";
import { useAuthStore } from "@/stores/auth-store";
import { formatDayLabel, todayWIB } from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";

type FilterKind = "all" | GatewayAlertKind;

const FILTERS: { key: FilterKind; label: string; shortLabel: string }[] = [
  { key: "overdue", label: "Terlambat", shortLabel: "Telat" },
  { key: "warning", label: "Hampir", shortLabel: "Hampir" },
  { key: "unfinished", label: "Belum Selesai", shortLabel: "Belum" },
  { key: "all", label: "Semua", shortLabel: "Semua" },
];

function statusLabel(item: GatewayAlertItem) {
  if (item.kind === "overdue") return `Terlambat ${Math.abs(item.diffMinutes)} mnt`;
  if (item.kind === "unfinished") return "Tidak selesai";
  if (item.jamTiba) {
    return item.diffMinutes === 0
      ? "Tepat waktu"
      : `Hampir terlambat (${item.diffMinutes} mnt)`;
  }
  return `Sisa ${item.diffMinutes} mnt`;
}

function statusBadgeClass(item: GatewayAlertItem) {
  if (item.kind === "overdue") return "bg-rose-100 text-rose-700";
  if (item.kind === "unfinished") return "bg-slate-200/80 text-slate-600";
  return "bg-amber-100 text-amber-800";
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  unit,
  hint,
  tone,
  accent,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  unit: string;
  hint: string;
  tone?: "rose" | "amber" | "emerald";
  accent?: boolean;
}) {
  return (
    <Card
      className={cn(
        "rounded-xl border-slate-200/80 shadow-xs",
        accent && "border-[#0c1e3a]/15 bg-[#0c1e3a] text-white"
      )}
    >
      <CardContent className="p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <p
            className={cn(
              "truncate text-[10px] font-bold uppercase tracking-wider sm:text-[11px]",
              accent ? "text-white/60" : "text-slate-400"
            )}
          >
            {label}
          </p>
          <Icon
            className={cn(
              "h-4 w-4 shrink-0",
              accent
                ? "text-white/50"
                : tone === "rose"
                  ? "text-rose-500"
                  : tone === "amber"
                    ? "text-amber-500"
                    : tone === "emerald"
                      ? "text-emerald-600"
                      : "text-slate-300"
            )}
          />
        </div>
        <div className="mt-1.5 flex items-baseline gap-1.5 sm:mt-2">
          <span
            className={cn(
              "text-xl font-black tabular-nums sm:text-2xl",
              accent ? "text-white" : tone === "rose" ? "text-rose-600" : "text-slate-900"
            )}
          >
            {value}
          </span>
          <span
            className={cn(
              "text-[11px] font-semibold sm:text-xs",
              accent ? "text-white/60" : "text-slate-500"
            )}
          >
            {unit}
          </span>
        </div>
        <p
          className={cn(
            "mt-1 truncate text-[10px] sm:text-[11px]",
            accent ? "text-white/65" : "text-slate-500"
          )}
        >
          {hint}
        </p>
      </CardContent>
    </Card>
  );
}

function MuatanStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
      <p className="truncate text-[9px] font-bold uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-0.5 truncate text-sm font-bold tabular-nums text-slate-800">{value}</p>
      {hint && <p className="truncate text-[9px] text-slate-400">{hint}</p>}
    </div>
  );
}

function DriverCard({ item }: { item: GatewayAlertItem }) {
  const [open, setOpen] = useState(false);
  const gatewayLabel = item.gatewayAkhirNama || item.namaGateway;
  const gatewayBadge = item.gatewayAkhir;
  const konfirmasiHint = !item.hasKonfirmasi
    ? "Belum konfirmasi"
    : gatewayBadge
      ? `GW ${gatewayBadge}`
      : "Terkonfirmasi";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border transition-all",
        item.kind === "overdue"
          ? "border-rose-200/90 bg-rose-50/45"
          : item.kind === "unfinished"
            ? "border-slate-200 bg-slate-50/70"
            : "border-amber-200/90 bg-amber-50/45"
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-2.5 px-3 py-3 text-left transition-colors hover:bg-white/40 sm:gap-3"
      >
        <span
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            item.kind === "overdue"
              ? "bg-rose-500"
              : item.kind === "unfinished"
                ? "bg-slate-400"
                : "bg-amber-500"
          )}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-[13px] font-bold text-slate-900 sm:text-sm">
              {item.namaDriver}
            </p>
            <span className="shrink-0 rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
              {item.nopol}
            </span>
            <span className="shrink-0 rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
              Rit {item.ritaseKe}
            </span>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate">
                {gatewayLabel}
                {gatewayBadge ? ` (${gatewayBadge})` : ""}
              </span>
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
              <Clock className="h-3 w-3 shrink-0 text-slate-400" />
              Batas {item.jamSelesai}
              {item.jamTiba ? ` · Selesai ${item.jamTiba}` : ""}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums",
                statusBadgeClass(item)
              )}
            >
              {statusLabel(item)}
            </span>
            <span className="text-[11px] tabular-nums text-slate-500">
              Koli <strong className="text-slate-700">{formatNumber(item.koliGatewayAkhir)}</strong>
              {" · "}Ecer{" "}
              <strong className="text-slate-700">{formatNumber(item.ecerGatewayAkhir)}</strong>
              {" · "}HV{" "}
              <strong className="text-slate-700">{formatNumber(item.hvGatewayAkhir)}</strong>
            </span>
          </div>

          {!item.hasKonfirmasi && (
            <p className="mt-1 text-[10px] text-slate-400">
              Belum ada konfirmasi untuk gateway akhir.
            </p>
          )}
        </div>
        <ChevronDown
          className={cn(
            "mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="border-t border-slate-200/80 bg-white/80 px-3 pb-3 pt-2.5">
          <p className="mb-2 text-[10px] text-slate-500">
            Muatan tujuan <strong className="text-slate-700">{gatewayLabel}</strong>
            {gatewayBadge ? ` (${gatewayBadge})` : ""} · hanya dari konfirmasi
          </p>
          <div className="grid grid-cols-3 gap-2">
            <MuatanStat
              label="Koli"
              value={formatNumber(item.koliGatewayAkhir)}
              hint={konfirmasiHint}
            />
            <MuatanStat
              label="Ecer"
              value={formatNumber(item.ecerGatewayAkhir)}
              hint={konfirmasiHint}
            />
            <MuatanStat
              label="High Value"
              value={formatNumber(item.hvGatewayAkhir)}
              hint={konfirmasiHint}
            />
          </div>
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="truncate font-mono text-[10px] text-slate-400">
              {item.kodeRitase} · Status {item.status || "-"}
            </p>
            <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:items-center">
              {item.waUrl && (
                <a
                  href={item.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[11px] font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-700 sm:py-1.5",
                    !(item.idKendaraan > 0) && "col-span-2"
                  )}
                >
                  <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Hubungi Driver</span>
                </a>
              )}
              {item.idKendaraan > 0 && (
                <Link
                  href={`/armada/live-map?kendaraan=${item.idKendaraan}`}
                  className={cn(
                    "inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 sm:py-1.5",
                    !item.waUrl && "col-span-2"
                  )}
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                  <span className="truncate">Pantau Peta</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PerluPerhatianContent() {
  const searchParams = useSearchParams();
  const initialTanggal = searchParams.get("tanggal") || todayWIB();
  const [tanggal, setTanggal] = useState(initialTanggal);
  const [filter, setFilter] = useState<FilterKind>("overdue");
  const [activeRit, setActiveRit] = useState<"all" | number>("all");
  const [q, setQ] = useState("");

  const attention = useRitaseGatewayAlerts({ tanggal, includeUnfinished: true });

  const counts = useMemo(() => {
    const result: Record<FilterKind, number> = {
      all: 0,
      overdue: 0,
      warning: 0,
      unfinished: 0,
    };
    for (const item of attention.items) {
      result.all += 1;
      result[item.kind] += 1;
    }
    return result;
  }, [attention.items]);

  const filteredByStatus = useMemo(
    () => attention.items.filter((item) => filter === "all" || item.kind === filter),
    [attention.items, filter]
  );

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return filteredByStatus;
    return filteredByStatus.filter((item) =>
      [
        item.namaDriver,
        item.nopol,
        item.namaGateway,
        item.gatewayAkhirNama,
        item.gatewayAkhir,
        item.kodeRitase,
      ].some((value) => String(value ?? "").toLowerCase().includes(needle))
    );
  }, [filteredByStatus, q]);

  const ritKeys = useMemo(() => {
    const keys = new Set<number>([1, 2, 3]);
    for (const item of attention.items) keys.add(item.ritaseKe || 1);
    return Array.from(keys).sort((a, b) => a - b);
  }, [attention.items]);

  const currentRit: "all" | number =
    activeRit === "all" || ritKeys.includes(activeRit) ? activeRit : "all";
  const currentItems = useMemo(
    () =>
      currentRit === "all"
        ? filtered
        : filtered.filter((item) => (item.ritaseKe || 1) === currentRit),
    [filtered, currentRit]
  );

  const totalKoli = useMemo(
    () => currentItems.reduce((sum, item) => sum + item.koliGatewayAkhir, 0),
    [currentItems]
  );

  const activeFilterLabel = FILTERS.find((f) => f.key === filter)?.label ?? "Semua";
  const ritSuffix = currentRit === "all" ? "" : ` pada Rit ${currentRit}`;

  const emptyText = q.trim()
    ? `Tidak ada hasil yang cocok dengan "${q.trim()}"${ritSuffix}.`
    : filter === "overdue"
      ? `Tidak ada driver terlambat${ritSuffix} pada tanggal ini.`
      : filter === "warning"
        ? `Tidak ada driver yang hampir terlambat${ritSuffix}.`
        : filter === "unfinished"
          ? `Tidak ada driver yang belum menyelesaikan ritase${ritSuffix}.`
          : `Tidak ada driver yang perlu perhatian${ritSuffix}.`;

  return (
    <div className="flex flex-col gap-4 pb-16">
      <PageHeader
        title="Keterlambatan"
        description={`Pantau driver yang terlambat atau belum menyelesaikan ritase · ${formatDayLabel(tanggal)}`}
        crumbs={[
          { label: "Business Insight", href: "/" },
          { label: "Keterlambatan" },
        ]}
        actions={
          <DateFilterActions
            value={tanggal}
            onChange={setTanggal}
            max={attention.today}
            onRefresh={() => void attention.refetch()}
            isFetching={attention.isFetching}
            ariaLabel="Tanggal laporan keterlambatan"
          />
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <SummaryCard
          icon={AlertTriangle}
          label="Total Perhatian"
          value={formatNumber(counts.all)}
          unit="driver"
          hint="Seluruh status"
          accent
        />
        <SummaryCard
          icon={Clock}
          label="Terlambat"
          value={formatNumber(counts.overdue)}
          unit="driver"
          hint="Melewati batas waktu"
          tone="rose"
        />
        <SummaryCard
          icon={Truck}
          label={currentRit === "all" ? "Tampil Saat Ini" : `Tab Rit ${currentRit}`}
          value={formatNumber(currentItems.length)}
          unit="driver"
          hint={currentRit === "all" ? `Semua ritase · ${activeFilterLabel}` : activeFilterLabel}
        />
        <SummaryCard
          icon={Package}
          label="Total Koli"
          value={formatNumber(totalKoli)}
          unit="koli"
          hint="Konfirmasi gateway akhir"
          tone="emerald"
        />
      </div>

      <Card className="overflow-hidden rounded-xl border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-3 border-b border-slate-100 px-3.5 pb-3 pt-3.5">
          {/* Baris 1: Judul + Search (selaras dengan Dropper, Dilayani, Driver & Rute) */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                Daftar Driver Perlu Perhatian
              </CardTitle>
              <p className="mt-0.5 text-[10px] leading-relaxed text-slate-500">
                {formatDayLabel(tanggal)} · Koli, ecer, &amp; HV dari konfirmasi kapten/gudang
                gateway akhir.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Cari driver, nopol, gateway..."
                className="h-9 pl-8 pr-7 text-xs"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="h-px bg-slate-100" />

          {/* Baris 2: Filter Status & Filter Ritase seragam segmented bar (selaras Foto Manifest & Export Excel) */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            {/* Segmented Filter Status */}
            <div className="grid w-full grid-cols-4 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs sm:flex sm:w-auto">
              <span className="hidden items-center gap-1 px-1.5 text-[11px] font-bold text-slate-400 sm:inline-flex">
                <Filter className="h-3 w-3" />
                Status:
              </span>
              {FILTERS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setFilter(option.key)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all",
                    filter === option.key
                      ? "bg-white text-slate-900 shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <span className="sm:hidden">{option.shortLabel}</span>
                  <span className="hidden sm:inline">{option.label}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.2 text-[10px] font-mono tabular-nums",
                      option.key === "overdue" && counts.overdue > 0
                        ? "bg-rose-100 text-rose-700"
                        : filter === option.key
                          ? "bg-slate-200/80 text-slate-700"
                          : "bg-slate-200/60 text-slate-500"
                    )}
                  >
                    {formatNumber(counts[option.key])}
                  </span>
                </button>
              ))}
            </div>

            {/* Segmented Filter Ritase */}
            <div
              className="grid w-full items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs sm:flex sm:w-auto"
              style={{ gridTemplateColumns: `repeat(${ritKeys.length + 1}, minmax(0, 1fr))` }}
            >
              <span className="hidden px-1.5 text-[11px] font-bold text-slate-400 sm:inline">
                Ritase:
              </span>
              <button
                type="button"
                onClick={() => setActiveRit("all")}
                className={cn(
                  "inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all",
                  currentRit === "all"
                    ? "bg-white text-slate-900 shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <span>Semua</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px] font-mono tabular-nums",
                    currentRit === "all"
                      ? "bg-slate-200/80 text-slate-700"
                      : "bg-slate-200/60 text-slate-500"
                  )}
                >
                  {formatNumber(filtered.length)}
                </span>
              </button>
              {ritKeys.map((rit) => {
                const count = filtered.filter((item) => (item.ritaseKe || 1) === rit).length;
                return (
                  <button
                    key={rit}
                    type="button"
                    onClick={() => setActiveRit(rit)}
                    className={cn(
                      "inline-flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all",
                      currentRit === rit
                        ? "bg-white text-slate-900 shadow-xs font-bold"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    <span className="sm:hidden">R{rit}</span>
                    <span className="hidden sm:inline">Rit {rit}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px] font-mono tabular-nums",
                        currentRit === rit
                          ? "bg-slate-200/80 text-slate-700"
                          : "bg-slate-200/60 text-slate-500"
                      )}
                    >
                      {formatNumber(count)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-3 sm:p-3.5">
          {attention.isLoading ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          ) : attention.isError ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <p className="text-sm text-rose-600">Gagal memuat data keterlambatan.</p>
              <button
                type="button"
                onClick={() => void attention.refetch()}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Coba lagi
              </button>
            </div>
          ) : currentItems.length === 0 ? (
            <div className="flex flex-col items-center gap-1.5 py-12 text-center">
              <p className="text-sm font-medium text-slate-500">{emptyText}</p>
              <p className="max-w-sm text-xs leading-relaxed text-slate-400">
                {attention.isHistorical
                  ? "Tanggal lampau memakai waktu selesai aktual driver."
                  : "Data diperbarui setiap 15 detik selama masih hari ini."}
              </p>
            </div>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {currentItems.map((item) => (
                <DriverCard key={item.idRitase} item={item} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function PerluPerhatianPage() {
  const role = useAuthStore((state) => state.user?.role);

  if (role !== "direktur") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Keterlambatan"
          description="Pantau driver yang terlambat atau belum menyelesaikan ritase."
        />
        <Card className="border-slate-200">
          <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold">Akses terbatas</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Halaman ini hanya dapat diakses oleh role Direktur.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <PerluPerhatianContent />;
}

export default function Page() {
  return (
    <Suspense
      fallback={<div className="p-6 text-sm text-slate-400">Memuat data keterlambatan...</div>}
    >
      <PerluPerhatianPage />
    </Suspense>
  );
}

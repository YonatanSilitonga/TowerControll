"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  Clock,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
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

const FILTERS: { key: FilterKind; label: string }[] = [
  { key: "overdue", label: "Terlambat" },
  { key: "warning", label: "Hampir" },
  { key: "unfinished", label: "Belum Selesai" },
  { key: "all", label: "Semua" },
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

function statusTone(item: GatewayAlertItem) {
  if (item.kind === "overdue") return "text-rose-700";
  if (item.kind === "unfinished") return "text-slate-500";
  return "text-amber-700";
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  hint,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  hint?: string;
  tone?: "rose" | "amber" | "emerald";
}) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2">
      <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        <Icon
          className={cn(
            "h-3.5 w-3.5 shrink-0",
            tone === "rose" && "text-rose-500",
            tone === "amber" && "text-amber-500",
            tone === "emerald" && "text-emerald-600"
          )}
        />
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-0.5 truncate text-lg font-bold tabular-nums text-slate-800">{value}</p>
      {hint && <p className="truncate text-[10px] text-slate-400">{hint}</p>}
    </div>
  );
}

function MuatanStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 text-sm font-bold tabular-nums text-slate-800">{value}</p>
      {hint && <p className="text-[9px] text-slate-400">{hint}</p>}
    </div>
  );
}

function DriverCard({ item }: { item: GatewayAlertItem }) {
  const [open, setOpen] = useState(false);
  const gatewayLabel = item.gatewayAkhirNama || item.namaGateway;
  const gatewayBadge = item.gatewayAkhir;
  const konfirmasiHint = !item.hasKonfirmasi
    ? "Belum ada konfirmasi"
    : gatewayBadge
      ? `gateway ${gatewayBadge}`
      : "gateway belum terdeteksi";

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border",
        item.kind === "overdue"
          ? "border-rose-200 bg-rose-50/40"
          : item.kind === "unfinished"
            ? "border-slate-200 bg-slate-50/60"
            : "border-amber-200 bg-amber-50/40"
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 px-3 py-3 text-left"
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
            <p className="truncate text-sm font-bold text-slate-900">{item.namaDriver}</p>
            <span className="shrink-0 rounded bg-white/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
              {item.nopol}
            </span>
            <span className="shrink-0 rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
              Rit {item.ritaseKe}
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-slate-500">
            <MapPin className="mr-0.5 inline h-3 w-3" />
            {gatewayLabel}
            {gatewayBadge ? ` (${gatewayBadge})` : ""} · Batas {item.jamSelesai}
            {item.jamTiba ? ` · Selesai ${item.jamTiba}` : ""}
          </p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
            <span className={cn("font-bold", statusTone(item))}>{statusLabel(item)}</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-500">
              Koli {formatNumber(item.koliGatewayAkhir)} · Ecer{" "}
              {formatNumber(item.ecerGatewayAkhir)} · HV {formatNumber(item.hvGatewayAkhir)}
            </span>
          </div>
          {!item.hasKonfirmasi && (
            <p className="mt-0.5 text-[10px] text-slate-400">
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
        <div className="border-t border-slate-200/80 bg-white/70 px-3 pb-3 pt-2.5">
          <p className="mb-2 text-[10px] text-slate-400">
            Muatan tujuan {gatewayLabel}
            {gatewayBadge ? ` (${gatewayBadge})` : ""} · hanya dari konfirmasi
          </p>
          <div className="grid grid-cols-3 gap-2">
            <MuatanStat label="Koli" value={formatNumber(item.koliGatewayAkhir)} hint={konfirmasiHint} />
            <MuatanStat label="Ecer" value={formatNumber(item.ecerGatewayAkhir)} hint={konfirmasiHint} />
            <MuatanStat label="High Value" value={formatNumber(item.hvGatewayAkhir)} hint={konfirmasiHint} />
          </div>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] text-slate-400">
              {item.kodeRitase} · Status {item.status || "-"}
            </p>
            {item.waUrl && (
              <a
                href={item.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Hubungi Driver
              </a>
            )}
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
  const [activeRit, setActiveRit] = useState(1);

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

  const filtered = useMemo(
    () => attention.items.filter((item) => filter === "all" || item.kind === filter),
    [attention.items, filter]
  );

  const ritKeys = useMemo(() => {
    const keys = new Set<number>([1, 2, 3]);
    for (const item of attention.items) keys.add(item.ritaseKe || 1);
    return Array.from(keys).sort((a, b) => a - b);
  }, [attention.items]);

  const currentRit = ritKeys.includes(activeRit) ? activeRit : ritKeys[0] ?? 1;
  const currentItems = useMemo(
    () => filtered.filter((item) => (item.ritaseKe || 1) === currentRit),
    [filtered, currentRit]
  );

  const totalKoli = useMemo(
    () => filtered.reduce((sum, item) => sum + item.koliGatewayAkhir, 0),
    [filtered]
  );

  const emptyText =
    filter === "overdue"
      ? "Tidak ada driver terlambat pada tanggal ini."
      : filter === "warning"
        ? "Tidak ada driver yang hampir terlambat."
        : filter === "unfinished"
          ? "Tidak ada driver yang belum menyelesaikan ritase."
          : "Tidak ada driver yang perlu perhatian.";

  return (
    <div className="flex flex-col gap-4 pb-16">
      <PageHeader
        title="Keterlambatan"
        description={`Pantau driver yang terlambat atau belum menyelesaikan ritase · ${formatDayLabel(tanggal)}`}
        crumbs={[{ label: "Dasbor", href: "/" }, { label: "Keterlambatan" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                type="date"
                value={tanggal}
                max={attention.today}
                onChange={(event) => setTanggal(event.target.value || attention.today)}
                className="h-9 w-[160px] pl-8"
                aria-label="Pilih tanggal"
              />
            </div>
            <button
              type="button"
              onClick={() => attention.refetch()}
              disabled={attention.isLoading}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", attention.isLoading && "animate-spin")} />
              Refresh
            </button>
          </div>
        }
      />

      <Card className="border-slate-200 shadow-sm">
        <CardContent className="grid grid-cols-2 gap-2 p-3 sm:grid-cols-4">
          <SummaryStat
            icon={AlertTriangle}
            label="Total Perhatian"
            value={formatNumber(counts.all)}
            hint="seluruh status"
            tone="amber"
          />
          <SummaryStat
            icon={Clock}
            label="Terlambat"
            value={formatNumber(counts.overdue)}
            hint="melewati batas"
            tone="rose"
          />
          <SummaryStat
            icon={Truck}
            label="Di Tab Ini"
            value={formatNumber(currentItems.length)}
            hint={`Rit ${currentRit}`}
          />
          <SummaryStat
            icon={Package}
            label="Total Koli"
            value={formatNumber(totalKoli)}
            hint="gateway akhir"
            tone="emerald"
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => setFilter(option.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors",
              filter === option.key
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            )}
          >
            {option.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                filter === option.key ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
              )}
            >
              {formatNumber(counts[option.key])}
            </span>
          </button>
        ))}
      </div>

      <p className="text-[10px] leading-relaxed text-slate-400">
        Koli, ecer, dan HV dihitung dari konfirmasi kapten/gudang untuk gateway akhir
        masing-masing driver. AWB tidak ditampilkan.
      </p>

      <div className="flex gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1">
        {ritKeys.map((rit) => {
          const count = filtered.filter((item) => (item.ritaseKe || 1) === rit).length;
          return (
            <button
              key={rit}
              type="button"
              onClick={() => setActiveRit(rit)}
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-xs font-bold transition-colors",
                currentRit === rit
                  ? "bg-[#0c1e3a] text-white"
                  : "text-slate-500 hover:bg-slate-50"
              )}
            >
              Rit {rit}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                  currentRit === rit ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                )}
              >
                {formatNumber(count)}
              </span>
            </button>
          );
        })}
      </div>

      {attention.isLoading ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : attention.isError ? (
        <Card className="border-slate-200">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <p className="text-sm text-rose-600">Gagal memuat data perhatian.</p>
            <button
              type="button"
              onClick={() => attention.refetch()}
              className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Coba lagi
            </button>
          </CardContent>
        </Card>
      ) : currentItems.length === 0 ? (
        <Card className="border-slate-200">
          <CardContent className="flex flex-col items-center gap-1.5 py-12 text-center">
            <p className="text-sm font-medium text-slate-500">{emptyText}</p>
            <p className="max-w-sm text-xs leading-relaxed text-slate-400">
              {attention.isHistorical
                ? "Tanggal lampau memakai waktu selesai aktual driver."
                : "Data diperbarui setiap 15 detik selama masih hari ini."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {currentItems.map((item) => (
            <DriverCard key={item.idRitase} item={item} />
          ))}
        </div>
      )}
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
      fallback={<div className="p-6 text-sm text-slate-400">Memuat data perhatian...</div>}
    >
      <PerluPerhatianPage />
    </Suspense>
  );
}

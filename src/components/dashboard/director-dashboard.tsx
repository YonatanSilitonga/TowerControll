"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Clock,
  Gem,
  MapPin,
  MessageCircle,
  Package,
  PackageCheck,
  RefreshCw,
  Store,
  Truck,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { FleetEffectivenessCard } from "@/components/dashboard/fleet-effectiveness-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateFilterActions } from "@/components/ui/date-toolbar";
import { InfoTip } from "@/components/ui/info-tip";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useDirectorDashboard } from "@/hooks/use-director-dashboard";
import {
  useRitaseGatewayAlerts,
  type GatewayAlertItem,
} from "@/hooks/use-ritase-gateway-alerts";
import { formatDayLabel, todayWIB } from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";

const TONES = {
  navy: "bg-[#0c1e3a] text-white",
  amber: "bg-amber-100 text-amber-700",
  emerald: "bg-emerald-100 text-emerald-700",
  blue: "bg-blue-100 text-blue-700",
  rose: "bg-rose-100 text-rose-700",
  slate: "bg-slate-100 text-slate-600",
  sky: "bg-sky-100 text-sky-700",
} as const;

type Tone = keyof typeof TONES;

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

function DeltaPill({
  current,
  previous,
  inverse = false,
}: {
  current: number;
  previous: number;
  inverse?: boolean;
}) {
  const diff = current - previous;

  if (previous === 0 && current === 0) {
    return (
      <span className="text-[11px] font-medium text-slate-400">
        Sama seperti hari sebelumnya
      </span>
    );
  }

  const up = diff >= 0;
  const good = inverse ? !up : up;
  const pct = previous > 0 ? Math.round((diff / previous) * 100) : null;

  return (
    <span
      className={cn(
        "inline-flex flex-wrap items-center gap-1 text-[11px] font-semibold",
        good ? "text-emerald-600" : "text-rose-600"
      )}
    >
      {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      <span>{diff > 0 ? "+" : ""}{formatNumber(diff)}</span>
      {pct !== null && (
        <span className="font-normal text-slate-400">
          ({pct > 0 ? "+" : ""}{pct}%)
        </span>
      )}
      <span className="font-normal text-slate-400">vs hari sebelumnya</span>
    </span>
  );
}

function HeroCard({
  label,
  value,
  unit,
  icon: Icon,
  tone,
  info,
  href,
  badge,
  delta,
  children,
}: {
  label: string;
  value: string | number;
  unit: string;
  icon: LucideIcon;
  tone: Tone;
  info: string;
  href?: string;
  badge?: string;
  delta?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const content = (
    <CardContent className="p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              {label}
            </p>
            {badge && (
              <span className="shrink-0 rounded-full bg-amber-50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-amber-700 ring-1 ring-amber-100">
                {badge}
              </span>
            )}
            <InfoTip text={info} align="right" />
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
              {value}
            </span>
            <span className="text-[11px] font-semibold text-slate-500">{unit}</span>
          </div>
        </div>
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 ease-out group-hover:scale-110",
            TONES[tone]
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>

      {delta && <div className="mt-1.5 min-h-4">{delta}</div>}
      {children && <div className="mt-2.5">{children}</div>}
    </CardContent>
  );

  const className = cn(
    "min-w-0 rounded-xl border-slate-200 shadow-sm",
    href &&
      "transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-[#0c1e3a]/30 hover:shadow-lg hover:ring-1 hover:ring-[#0c1e3a]/10 active:translate-y-0"
  );

  if (href) {
    return (
      <Card className={className}>
        <Link
          href={href}
          aria-label={`Buka ${label}`}
          className="group block rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0c1e3a]/30"
        >
          {content}
        </Link>
      </Card>
    );
  }

  return <Card className={className}>{content}</Card>;
}

function MiniStat({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
}) {
  return (
    <div className="min-w-0 rounded-md border border-slate-100 bg-slate-50 px-1.5 py-1.5 sm:px-2">
      <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
        {Icon && <Icon className="h-3 w-3 shrink-0" />}
        <span className="truncate">{label}</span>
      </div>
      <p className="mt-0.5 truncate text-[11px] font-bold tabular-nums text-slate-800 sm:text-xs">{value}</p>
      {hint && <p className="truncate text-[9px] text-slate-400">{hint}</p>}
    </div>
  );
}

function AttentionGroup({
  title,
  items,
  tone,
}: {
  title: string;
  items: GatewayAlertItem[];
  tone: "rose" | "amber";
}) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1.5">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            tone === "rose" ? "bg-rose-500" : "bg-amber-500"
          )}
        />
        <p
          className={cn(
            "text-[9px] font-bold uppercase tracking-wider",
            tone === "rose" ? "text-rose-700" : "text-amber-700"
          )}
        >
          {title}
        </p>
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 text-[9px] font-bold tabular-nums",
            tone === "rose"
              ? "bg-rose-100 text-rose-700"
              : "bg-amber-100 text-amber-700"
          )}
        >
          {items.length}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {items.map((item) => (
          <AttentionDriverRow key={item.idRitase} item={item} />
        ))}
      </div>
    </div>
  );
}

function AttentionDriverRow({ item }: { item: GatewayAlertItem }) {
  const label = item.isOverdue
    ? `Terlambat ${Math.abs(item.diffMinutes)} mnt`
    : item.jamTiba
      ? item.diffMinutes === 0
        ? "Tepat waktu"
        : `Hampir terlambat (${item.diffMinutes} mnt)`
      : `Sisa ${item.diffMinutes} mnt`;

  return (
    <div
      className={cn(
        "rounded-lg border px-2 py-1.5",
        item.isOverdue
          ? "border-rose-200 bg-rose-50/70"
          : "border-amber-200 bg-amber-50/70"
      )}
    >
      <div className="flex items-start gap-2">
        <span
          className={cn(
            "mt-1 h-1.5 w-1.5 shrink-0 rounded-full",
            item.isOverdue ? "bg-rose-500" : "bg-amber-500"
          )}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            <p className="truncate text-[11px] font-bold text-slate-900">{item.namaDriver}</p>
            <span className="shrink-0 rounded bg-white/80 px-1 py-0.5 font-mono text-[9px] font-semibold text-slate-600 ring-1 ring-slate-200">
              {item.nopol}
            </span>
            <span className="shrink-0 rounded-full bg-white/80 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 ring-1 ring-blue-100">
              Rit {item.ritaseKe}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[9px] text-slate-500">
            <MapPin className="mr-0.5 inline h-2.5 w-2.5" />
            {item.namaGateway} · Batas {item.jamSelesai}
            {item.jamTibaGateway ? ` · Tiba ${item.jamTibaGateway}` : ""}
            {item.jamTiba ? ` · Selesai ${item.jamTiba}` : ""}
          </p>
          <p
            className={cn(
              "text-[10px] font-bold",
              item.isOverdue ? "text-rose-700" : "text-amber-700"
            )}
          >
            {label}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-1">
          {item.waUrl ? (
            <a
              href={item.waUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={`Hubungi ${item.namaDriver}`}
              className="rounded-md bg-emerald-600 p-2 text-white transition-colors hover:bg-emerald-700 sm:p-1.5"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </a>
          ) : (
            <span
              title="Nomor HP tidak tersedia"
              className="rounded-md bg-slate-100 p-2 text-slate-400 sm:p-1.5"
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </span>
          )}
          {item.idKendaraan > 0 && (
            <Link
              href={`/armada/live-map?kendaraan=${item.idKendaraan}`}
              title="Pantau di peta"
              className="rounded-md border border-slate-200 bg-white p-2 text-blue-600 transition-colors hover:bg-blue-50 sm:p-1.5"
            >
              <MapPin className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

function TopListSkeleton() {
  return (
    <div className="space-y-1.5">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-10 w-full rounded-lg" />
      ))}
    </div>
  );
}

function DirectorDashboardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-3 w-72 max-w-full" />
        </div>
        <Skeleton className="h-9 w-44" />
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-[150px] rounded-xl" />
        ))}
      </div>
      <div className="grid gap-3 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-[240px] rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-[300px] rounded-xl" />
      <Skeleton className="h-[320px] rounded-xl" />
    </div>
  );
}

export function DirectorDashboard() {
  const [selectedDate, setSelectedDate] = useState(() => todayWIB());
  const today = todayWIB();
  const data = useDirectorDashboard(selectedDate);
  const attention = useRitaseGatewayAlerts({
    tanggal: selectedDate,
  });

  if (data.isLoading && !data.summary) {
    return <DirectorDashboardSkeleton />;
  }

  const summary = data.summary;
  const totalKendaraan = summary?.total_kendaraan ?? 0;
  const totalSeller = summary?.total_seller ?? 0;
  const totalDriver = summary?.total_driver ?? 0;
  const driverAktif = summary?.driver_aktif ?? 0;
  const driverTelat = summary?.driver_telat ?? 0;
  const armadaOnline = summary?.armada_online ?? 0;
  const sellerCoverage =
    totalSeller > 0 ? Math.round((data.uniqueSellers / totalSeller) * 100) : 0;

  const topSellers = [...data.sellers]
    .sort((a, b) => b.awb - a.awb || b.kunjungan - a.kunjungan)
    .slice(0, 5);

  const topImplants = data.implants
    .filter((implant) => implant.total_awb > 0)
    .sort((a, b) => b.total_awb - a.total_awb || b.kunjungan - a.kunjungan)
    .slice(0, 5);

  const topDroppers = [...data.dropperItems]
    .sort(
      (a, b) =>
        b.awb - a.awb ||
        b.entries - a.entries ||
        a.nama.localeCompare(b.nama, "id")
    )
    .slice(0, 5);

  const lateItems = attention.items.filter((item) => item.kind === "overdue");
  const nearItems = attention.items.filter((item) => item.kind === "warning");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="mt-0.5 text-xl font-bold tracking-tight text-[#0c1e3a] sm:text-2xl">
            Dasbor
          </h1>
          <p className="mt-0.5 text-[11px] text-slate-500 sm:text-xs">
            Muatan, ritase, dan produktivitas operasional per tanggal.
          </p>
        </div>

        <DateFilterActions
          value={selectedDate}
          onChange={setSelectedDate}
          max={today}
          ariaLabel="Pilih tanggal dashboard"
        />
      </div>

      {data.error && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] text-rose-700">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <p className="min-w-0 flex-1">
            Sebagian data gagal dimuat: <span className="font-semibold">{data.error}</span>
          </p>
          <button
            type="button"
            onClick={data.refetch}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-rose-200 bg-white px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Coba lagi
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        <HeroCard
          label="Total Muatan"
          value={data.loading.muatan ? "—" : formatNumber(data.totalMuatan)}
          unit="AWB"
          icon={Package}
          tone="navy"
          href="/dropper"
          info="Total AWB tanggal terpilih dari implan, pickup seller, dan dropper — mengikuti rekap Total Muatan Tower Control."
          delta={<DeltaPill current={data.totalMuatan} previous={data.totalMuatanPrevious} />}
        >
          <div className="grid grid-cols-3 gap-1.5">
            <MiniStat label="Implan" value={formatNumber(data.implanMuatan)} hint="AWB" icon={Gem} />
            <MiniStat label="Pickup" value={formatNumber(data.pickupMuatan)} hint="AWB" icon={Store} />
            <MiniStat label="Dropper" value={formatNumber(data.dropperMuatan)} hint="AWB" icon={Truck} />
          </div>
        </HeroCard>

        <HeroCard
          label="Muatan Outgoing"
          value={data.loading.muatan ? "—" : formatNumber(data.outgoingKoli)}
          unit="koli"
          icon={Warehouse}
          tone="sky"
          href={`/riwayat-outgoing?tanggal=${selectedDate}`}
          info="Total koli input koor OG untuk rit outgoing 1–3 pada tanggal terpilih. Ecer dan HV dihitung terpisah."
        >
          <div className="grid grid-cols-3 gap-1.5">
            <MiniStat label="Ecer" value={formatNumber(data.outgoingEcer)} hint="ecer" />
            <MiniStat label="HV" value={formatNumber(data.outgoingHv)} hint="item" />
            <MiniStat label="Grup" value={formatNumber(data.outgoingGroups)} hint="input" />
          </div>
        </HeroCard>

        <HeroCard
          label="Muatan Implan"
          value={data.loading.implan ? "—" : formatNumber(data.implanTotal)}
          unit="AWB"
          icon={MapPin}
          tone="blue"
          href="/implan-dilayani"
          info="Total AWB yang dicatat kapten untuk implant pada rit 1–3 di tanggal terpilih."
          delta={<DeltaPill current={data.implanTotal} previous={data.implanPreviousTotal} />}
        >
          <div className="grid grid-cols-3 gap-1.5">
            {data.implanRits.map((rit) => (
              <MiniStat
                key={rit.ritase_ke}
                label={`Rit ${rit.ritase_ke}`}
                value={formatNumber(rit.awb)}
                hint="AWB"
              />
            ))}
          </div>
        </HeroCard>

        <HeroCard
          label="Muatan Seller"
          value={data.loading.sellers ? "—" : formatNumber(data.sellerAWB)}
          unit="AWB"
          icon={Store}
          tone="emerald"
          href="/seller-dilayani"
          info="Total AWB pickup seller pada tanggal terpilih (dedup sesi 30 menit). Angka seller menunjukkan seller unik yang dilayani."
        >
          <div>
            <div className="flex items-center justify-between text-[10px] font-medium text-slate-500">
              <span>
                {data.loading.sellers
                  ? "Memuat seller..."
                  : `${formatNumber(data.uniqueSellers)} seller`}
              </span>
              <span className="font-bold text-slate-800">{sellerCoverage}%</span>
            </div>
            <Progress
              value={clampPercent(sellerCoverage)}
              className="mt-1.5 h-1.5 bg-slate-100"
              indicatorClassName="bg-emerald-500"
            />
            <p className="mt-1 text-[9px] text-slate-400">
              {formatNumber(data.uniqueSellers)} dari {formatNumber(totalSeller)} seller
            </p>
          </div>
        </HeroCard>

        <HeroCard
          label="Muatan Dropper"
          value={data.loading.muatan ? "—" : formatNumber(data.dropperMuatan)}
          unit="AWB"
          icon={PackageCheck}
          tone="rose"
          href="/dropper-dilayani"
          info={`Total AWB dropper yang diinput Tower Control pada tanggal terpilih. HV dan jumlah input ditampilkan sebagai informasi tambahan (${formatNumber(data.dropperHv)} HV · ${formatNumber(data.dropperEntries)} input).`}
          delta={<DeltaPill current={data.dropperMuatan} previous={data.dropperPrevious} />}
        >
          <div className="grid grid-cols-3 gap-1.5">
            {data.dropperRits.map((rit) => (
              <MiniStat
                key={rit.ritase_ke}
                label={`Rit ${rit.ritase_ke}`}
                value={formatNumber(rit.awb)}
                hint={`${formatNumber(rit.hv)} HV`}
              />
            ))}
          </div>
        </HeroCard>

        <HeroCard
          label="Driver Aktif"
          badge="Saat ini"
          value={formatNumber(driverAktif)}
          unit="driver"
          icon={Users}
          tone="amber"
          href="/driver-rute"
          info="Driver aktif berdasarkan status driver saat ini. KPI ini real-time dan tidak mengikuti tanggal terpilih."
        >
          <div className="grid grid-cols-2 gap-1.5">
            <MiniStat
              label="Armada Online"
              value={`${formatNumber(armadaOnline)}/${formatNumber(totalKendaraan)}`}
              hint="GPS aktif · saat ini"
              icon={Truck}
            />
            <MiniStat
              label="Driver >6 Jam"
              value={formatNumber(driverTelat)}
              hint={`${formatNumber(driverAktif)}/${formatNumber(totalDriver)} aktif`}
              icon={Clock}
            />
          </div>
        </HeroCard>
      </div>
      </div>

      <Card className="order-3 flex min-h-0 flex-col overflow-hidden rounded-xl border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-2 px-3.5 pb-2 pt-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                Keterlambatan
                <InfoTip
                  text="Driver yang mendekati atau melewati batas waktu tiba di gateway pada tanggal terpilih. Pilih tanggal di header untuk melihat tanggal lain."
                  align="right"
                />
              </CardTitle>
              <p className="mt-0.5 truncate text-[10px] text-slate-500">
                {formatDayLabel(attention.selectedDate)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {attention.items.length > 0 && (
                <div className="flex items-center gap-1">
                  <span
                    className={cn(
                      "whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-bold tabular-nums sm:text-[10px]",
                      lateItems.length > 0
                        ? "bg-rose-100 text-rose-700"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    Terlambat {lateItems.length}
                  </span>
                  <span
                    className={cn(
                      "whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-bold tabular-nums sm:text-[10px]",
                      nearItems.length > 0
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-500"
                    )}
                  >
                    Hampir {nearItems.length}
                  </span>
                </div>
              )}
              <Link
                href={`/perlu-perhatian?tanggal=${attention.selectedDate}`}
                className="inline-flex items-center gap-0.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                Lihat detail
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </CardHeader>
        <CardContent className="flex min-h-0 flex-1 flex-col gap-1.5 px-3 pb-3 pt-0">
          {attention.isLoading ? (
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : attention.isError ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-1 py-5 text-center">
              <p className="text-[10px] text-rose-600">Gagal memuat peringatan.</p>
              <button
                type="button"
                onClick={() => attention.refetch()}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"
              >
                Coba lagi
              </button>
            </div>
          ) : attention.items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-1 py-5 text-center">
              <p className="text-[11px] font-medium text-slate-500">
                Tidak ada driver terlambat atau hampir terlambat.
              </p>
              <p className="max-w-[220px] text-[9px] leading-relaxed text-slate-400">
                {attention.isHistorical
                  ? "Semua driver selesai tepat waktu atau data waktu selesai tidak tersedia."
                  : "Semua driver masih dalam batas waktu menuju gateway."}
              </p>
            </div>
          ) : (
            <div className="max-h-[220px] space-y-2 overflow-y-auto pr-0.5">
              <AttentionGroup title="Terlambat" items={lateItems} tone="rose" />
              <AttentionGroup
                title="Hampir Terlambat"
                items={nearItems}
                tone="amber"
              />
            </div>
          )}
          {!attention.isLoading && !attention.isError && attention.items.length > 0 && (
            <p className="mt-auto text-[9px] text-slate-400">
              {attention.isHistorical
                ? "Tanggal lampau memakai waktu selesai aktual."
                : "Peringatan diperbarui setiap 15 detik."}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="order-4 min-w-0">
        <FleetEffectivenessCard selectedDate={selectedDate} />
      </div>

      <div className="order-2 grid min-h-0 gap-3 xl:grid-cols-3">
        <Card className="order-2 flex min-h-0 flex-col overflow-hidden rounded-xl border-slate-200 shadow-sm">
          <CardHeader className="px-3.5 pb-2 pt-3.5">
            <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Store className="h-4 w-4 text-emerald-600" />
              Top Seller
              <InfoTip text="Diurutkan berdasarkan total AWB pickup pada tanggal terpilih." align="right" />
            </CardTitle>
            <p className="text-[10px] text-slate-500">
              Kontribusi AWB pickup · {formatDayLabel(selectedDate)}
            </p>
          </CardHeader>
          <CardContent className="min-h-0 flex-1 px-2.5 pb-3 pt-0">
            {data.loading.sellers ? (
              <TopListSkeleton />
            ) : topSellers.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-slate-400">Belum ada data seller</p>
            ) : (
              <div className="h-full space-y-0.5 overflow-y-auto">
                {topSellers.map((seller, index) => (
                  <div
                    key={seller.key ?? seller.id}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5",
                      index === 0 ? "bg-amber-50/70" : "hover:bg-slate-50",
                      index >= 3 && "hidden sm:flex"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                        index < 3 ? "bg-[#0c1e3a] text-white" : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-slate-800">
                        {seller.nama || seller.kode || "-"}
                      </p>
                      <p className="truncate text-[9px] text-slate-500">
                        {seller.kota || "—"} · {formatNumber(seller.kunjungan)} kunjungan
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-bold tabular-nums text-slate-900">
                        {formatNumber(seller.awb)}
                      </p>
                      <p className="text-[9px] text-slate-400">AWB</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="order-1 flex min-h-0 flex-col overflow-hidden rounded-xl border-slate-200 shadow-sm">
          <CardHeader className="px-3.5 pb-2 pt-3.5">
            <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <MapPin className="h-4 w-4 text-blue-600" />
              Top Implan
              <InfoTip
                text="Diurutkan berdasarkan total AWB implant pada tanggal terpilih."
                align="right"
              />
            </CardTitle>
            <p className="text-[10px] text-slate-500">
              Kontribusi AWB implant · {formatDayLabel(selectedDate)}
            </p>
          </CardHeader>
          <CardContent className="min-h-0 flex-1 px-2.5 pb-3 pt-0">
            {data.loading.implants ? (
              <TopListSkeleton />
            ) : topImplants.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-slate-400">Belum ada data implant</p>
            ) : (
              <div className="h-full space-y-0.5 overflow-y-auto">
                {topImplants.map((implant, index) => (
                  <div
                    key={implant.id_implant}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5",
                      index === 0 ? "bg-blue-50/70" : "hover:bg-slate-50",
                      index >= 3 && "hidden sm:flex"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                        index < 3 ? "bg-[#0c1e3a] text-white" : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-slate-800">
                        {implant.nama_implant || implant.kode_implant || "-"}
                      </p>
                      <p className="truncate text-[9px] text-slate-500">
                        {implant.kota || "-"} · {formatNumber(implant.kunjungan)} kunjungan
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-bold tabular-nums text-slate-900">
                        {formatNumber(implant.total_awb)}
                      </p>
                      <p className="text-[9px] text-slate-400">AWB</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="order-3 flex min-h-0 flex-col overflow-hidden rounded-xl border-slate-200 shadow-sm">
          <CardHeader className="px-3.5 pb-2 pt-3.5">
            <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <PackageCheck className="h-4 w-4 text-rose-600" />
              Top Dropper
              <InfoTip
                text="Diurutkan berdasarkan total AWB dropper pada tanggal terpilih."
                align="right"
              />
            </CardTitle>
            <p className="text-[10px] text-slate-500">
              Kontribusi AWB dropper · {formatDayLabel(selectedDate)}
            </p>
          </CardHeader>
          <CardContent className="min-h-0 flex-1 px-2.5 pb-3 pt-0">
            {data.loading.dropper ? (
              <TopListSkeleton />
            ) : topDroppers.length === 0 ? (
              <p className="py-6 text-center text-[11px] text-slate-400">
                Belum ada data dropper
              </p>
            ) : (
              <div className="h-full space-y-0.5 overflow-y-auto">
                {topDroppers.map((dropper, index) => (
                  <div
                    key={`${dropper.id}-${dropper.kode}`}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5",
                      index === 0 ? "bg-rose-50/70" : "hover:bg-slate-50",
                      index >= 3 && "hidden sm:flex"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold",
                        index < 3 ? "bg-[#0c1e3a] text-white" : "bg-slate-100 text-slate-500"
                      )}
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-slate-800">
                        {dropper.nama || dropper.kode || "-"}
                      </p>
                      <p className="truncate text-[9px] text-slate-500">
                        {dropper.kode || "—"} · {formatNumber(dropper.entries)} input
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-bold tabular-nums text-slate-900">
                        {formatNumber(dropper.awb)}
                      </p>
                      <p className="text-[9px] text-slate-400">
                        AWB · {formatNumber(dropper.hv)} HV
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

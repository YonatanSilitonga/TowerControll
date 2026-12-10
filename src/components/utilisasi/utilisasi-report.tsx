"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarRange, Download, Gauge, RefreshCw, Settings2, Truck } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DatePickerField } from "@/components/ui/date-toolbar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CoverageBanner } from "@/components/utilisasi/coverage-banner";
import {
  DailyMatrix,
  type DrillTarget,
  type VehicleTarget,
} from "@/components/utilisasi/daily-matrix";
import { DayCategoryEditor } from "@/components/utilisasi/day-category-editor";
import { DrilldownModal } from "@/components/utilisasi/drilldown-modal";
import { TripTable } from "@/components/utilisasi/trip-table";
import { VehicleCapacityModal } from "@/components/utilisasi/vehicle-capacity-modal";
import { VehicleDailyModal } from "@/components/utilisasi/vehicle-daily-modal";
import {
  useDayCategories,
  useDeleteDayCategory,
  useUpsertDayCategory,
  useUtilisasi,
} from "@/hooks/use-utilisasi";
import {
  CATEGORY_LABEL,
  CATEGORY_ORDER,
  CATEGORY_TONE,
  addDays,
  todayWIB,
  weekRangeWIB,
} from "@/lib/day-category";
import { cn, exportCsv, formatNumber } from "@/lib/utils";
import type { DailyGroup, DayCategory, UtilisasiCoverage } from "@/types/utilisasi";

type UtilisasiTab = DayCategory | "detail";
type PresetKey = "mingguan" | "30" | "90" | "bulan-ini";

function presetRange(days: number, today: string): { start: string; end: string } {
  return { start: addDays(today, -(days - 1)), end: today };
}

interface UtilisasiReportProps {
  title: string;
  description: string;
  crumbs: { label: string; href?: string }[];
  canManageCategories?: boolean;
  canManageVehicleCapacity?: boolean;
  exportName?: string;
}

export function UtilisasiReport({
  title,
  description,
  crumbs,
  canManageCategories = false,
  canManageVehicleCapacity = false,
  exportName = "utilisasi-muatan",
}: UtilisasiReportProps) {
  // Tanggal dihitung setelah mount supaya tidak ada mismatch hidrasi pada
  // halaman yang di-prerender (build time vs waktu kunjungan).
  const [today, setToday] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [tab, setTab] = useState<UtilisasiTab>("normal");
  const [category, setCategory] = useState<DayCategory>("normal");
  const [drill, setDrill] = useState<DrillTarget | null>(null);
  const [vehicleDrill, setVehicleDrill] = useState<VehicleTarget | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [showCapacityModal, setShowCapacityModal] = useState(false);

  const { data, isLoading, isFetching, isError, error, refetch } = useUtilisasi(start, end);
  const categoriesQuery = useDayCategories(start, end, canManageCategories);
  const upsertCategory = useUpsertDayCategory();
  const deleteCategory = useDeleteDayCategory();

  useEffect(() => {
    const t = todayWIB();
    setToday(t);
    const r = presetRange(30, t);
    setStart(r.start);
    setEnd(r.end);
  }, []);

  const activePreset = useMemo<PresetKey | null>(() => {
    if (!today) return null;
    const mingguan = weekRangeWIB(today);
    if (start === mingguan.start && end === mingguan.end) return "mingguan";
    const r30 = presetRange(30, today);
    const r90 = presetRange(90, today);
    if (start === r30.start && end === r30.end) return "30";
    if (start === r90.start && end === r90.end) return "90";
    if (start === `${today.slice(0, 7)}-01` && end === today) return "bulan-ini";
    return null;
  }, [start, end, today]);

  const activeCategory: DayCategory = tab === "detail" ? category : tab;

  const dailyByCategory = useMemo<Record<DayCategory, DailyGroup[]>>(() => {
    const map: Record<DayCategory, DailyGroup[]> = {
      peak: [],
      normal: [],
      low: [],
    };
    for (const group of data?.daily ?? []) {
      map[group.day_category].push(group);
    }
    return map;
  }, [data]);

  const activeDaily = useMemo(
    () => data?.daily.filter((g) => g.day_category === activeCategory) ?? [],
    [data, activeCategory]
  );

  const activeTrips = useMemo(
    () => data?.trips.filter((t) => t.day_category === activeCategory) ?? [],
    [data, activeCategory]
  );

  const activeCoverage = useMemo<UtilisasiCoverage>(() => {
    const total = activeTrips.length;
    const withKoli = activeTrips.filter((t) => t.koli > 0).length;
    const withAwb = activeTrips.filter((t) => t.awb > 0).length;
    return {
      total_trips: total,
      trips_with_koli: withKoli,
      trips_with_awb: withAwb,
      koli_pct: total > 0 ? (withKoli / total) * 100 : 0,
      awb_pct: total > 0 ? (withAwb / total) * 100 : 0,
    };
  }, [activeTrips]);

  const handleStart = (value: string) => {
    setStart(value);
    if (value > end) setEnd(value);
  };

  const handleEnd = (value: string) => {
    setEnd(value);
    if (value < start) setStart(value);
  };

  const handleExport = () => {
    if (!data) return;
    exportCsv(
      `${exportName}_${activeCategory}_${start}_${end}`,
      [
        "Tanggal",
        "Kategori Hari",
        "Plat",
        "Jenis",
        "Driver",
        "Ritase Ke",
        "Metrik",
        "Muatan",
        "Kapasitas Min",
        "Kapasitas Max",
        "Utilisasi %",
        "Status",
        "Sumber",
        "Koli",
        "AWB",
      ],
      activeTrips.map((t) => [
        t.tanggal,
        t.day_category,
        t.plat_nomor,
        t.jenis_kendaraan,
        t.nama_driver,
        t.ritase_ke,
        t.metric,
        t.has_data ? t.load : "",
        t.capacity_min,
        t.capacity_max,
        t.pct === null ? "" : t.pct.toFixed(1),
        t.status,
        t.source,
        t.koli,
        t.awb,
      ])
    );
  };

  const vehicleCount = useMemo(() => {
    const ids = new Set<number>();
    for (const t of activeTrips) ids.add(t.id_kendaraan);
    return ids.size;
  }, [activeTrips]);

  const tripCount = activeTrips.length;

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={description}
        crumbs={crumbs}
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Button variant="outline" size="sm" className="h-9 flex-1 gap-1.5 text-xs sm:flex-none" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
              <span>Muat ulang</span>
            </Button>
            {canManageVehicleCapacity && (
              <Button
                variant="outline"
                size="sm"
                className="h-9 flex-1 gap-1.5 text-xs sm:flex-none"
                onClick={() => setShowCapacityModal(true)}
                title="Muatan per Truk"
              >
                <Truck className="h-3.5 w-3.5" />
                <span>Kapasitas</span>
              </Button>
            )}
            <Button variant="outline" size="sm" className="h-9 flex-1 gap-1.5 text-xs sm:flex-none" onClick={handleExport} disabled={!data || tripCount === 0}>
              <Download className="h-3.5 w-3.5" />
              <span>Ekspor CSV</span>
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-end sm:p-4">
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
            <div className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-slate-500">
              <span>Dari</span>
              <DatePickerField
                value={start}
                max={end}
                onChange={handleStart}
                ariaLabel="Tanggal mulai"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1 text-[11px] font-medium text-slate-500">
              <span>Sampai</span>
              <DatePickerField
                value={end}
                min={start}
                max={today || undefined}
                onChange={handleEnd}
                ariaLabel="Tanggal selesai"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: "mingguan" as PresetKey, label: "Mingguan", range: () => weekRangeWIB(today) },
              { key: "30" as PresetKey, label: "30 hari", range: () => presetRange(30, today) },
              { key: "90" as PresetKey, label: "90 hari", range: () => presetRange(90, today) },
            ].map((preset) => (
              <Button
                key={preset.key}
                type="button"
                size="sm"
                variant={activePreset === preset.key ? "default" : "outline"}
                disabled={!today}
                onClick={() => {
                  const r = preset.range();
                  setStart(r.start);
                  setEnd(r.end);
                }}
              >
                {preset.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant={activePreset === "bulan-ini" ? "default" : "outline"}
              disabled={!today}
              onClick={() => {
                setStart(`${today.slice(0, 7)}-01`);
                setEnd(today);
              }}
            >
              <CalendarRange className="h-3.5 w-3.5" /> Bulan ini
            </Button>
          </div>

          <div className="flex w-full items-center justify-between gap-4 border-t border-slate-100 pt-2 text-[11px] text-slate-400 dark:border-slate-800 sm:ml-auto sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
            <span>
              <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {formatNumber(tripCount)}
              </span>{" "}
              ritase
            </span>
            <span>
              <span className="font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                {formatNumber(vehicleCount)}
              </span>{" "}
              kendaraan
            </span>
          </div>
        </CardContent>
      </Card>

      {isError ? (
        <AlertBanner
          type="error"
          message={
            error instanceof Error
              ? error.message
              : "Gagal memuat data utilisasi muatan. Coba muat ulang."
          }
        />
      ) : null}

      {isLoading || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      ) : (
        <>
          <CoverageBanner
            coverage={activeCoverage}
            emptyMessage={`Belum ada ritase ${CATEGORY_LABEL[activeCategory]} pada periode ini.`}
          />

          <Tabs
            value={tab}
            onValueChange={(value) => {
              const next = value as UtilisasiTab;
              setTab(next);
              if (next !== "detail") setCategory(next);
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TabsList className="h-auto flex-wrap">
                {CATEGORY_ORDER.map((cat) => (
                  <TabsTrigger key={cat} value={cat}>
                    {CATEGORY_LABEL[cat]}
                  </TabsTrigger>
                ))}
                <TabsTrigger value="detail">Detail Ritase</TabsTrigger>
              </TabsList>

              {canManageCategories && tab !== "detail" && (
                <Button
                  type="button"
                  size="sm"
                  className="w-full sm:w-auto"
                  variant={showEditor ? "default" : "outline"}
                  onClick={() => setShowEditor((v) => !v)}
                >
                  <Settings2 className="h-4 w-4" />
                  Atur kategori hari
                </Button>
              )}
            </div>

            {CATEGORY_ORDER.map((cat) => (
              <TabsContent key={cat} value={cat} className="mt-3 space-y-4">
                <p className="text-xs text-slate-400">
                  Menampilkan hanya hari {CATEGORY_LABEL[cat]}. Klik nama kendaraan
                  untuk melihat card muatan per hari; klik sel tanggal untuk rincian
                  Rit 1/2/3.
                </p>
                <DailyMatrix
                  groups={dailyByCategory[cat]}
                  onDrill={setDrill}
                  onVehicleClick={setVehicleDrill}
                  emptyText={`Tidak ada hari ${CATEGORY_LABEL[cat]} pada periode ini.`}
                />
              </TabsContent>
            ))}

            <TabsContent value="detail" className="mt-3 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500">
                  Kategori:
                </span>
                {CATEGORY_ORDER.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "inline-flex rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset transition-colors",
                      category === cat
                        ? CATEGORY_TONE[cat]
                        : "bg-slate-50 text-slate-400 ring-slate-200 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-500 dark:ring-slate-700"
                    )}
                  >
                    {CATEGORY_LABEL[cat]}
                  </button>
                ))}
              </div>
              <TripTable
                trips={activeTrips}
                emptyText={`Tidak ada ritase ${CATEGORY_LABEL[category]} pada periode ini.`}
              />
            </TabsContent>
          </Tabs>

          {canManageCategories && showEditor && tab !== "detail" && (
            <DayCategoryEditor
              items={categoriesQuery.data?.items ?? []}
              loading={categoriesQuery.isLoading}
              saving={upsertCategory.isPending || deleteCategory.isPending}
              onSave={(tanggal, kategori) =>
                upsertCategory.mutate({ tanggal, kategori })
              }
              onReset={(tanggal) => deleteCategory.mutate(tanggal)}
            />
          )}
        </>
      )}

      <VehicleDailyModal
        vehicle={vehicleDrill}
        groups={activeDaily}
        onClose={() => setVehicleDrill(null)}
      />
      <VehicleCapacityModal
        open={showCapacityModal}
        onClose={() => setShowCapacityModal(false)}
      />
      <DrilldownModal target={drill} trips={activeTrips} onClose={() => setDrill(null)} />

      <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
        <Gauge className="h-3 w-3" />
        Persentase = total muatan ÷ (kapasitas maks × jumlah ritase berdata) × 100. Status Optimal
        jika persentase berada di antara min/max dan 100%.
      </p>
    </div>
  );
}

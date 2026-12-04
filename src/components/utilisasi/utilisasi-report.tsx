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
import { MonthlyMatrix } from "@/components/utilisasi/monthly-matrix";
import { TripTable } from "@/components/utilisasi/trip-table";
import { VehicleCapacityModal } from "@/components/utilisasi/vehicle-capacity-modal";
import { VehicleDailyModal } from "@/components/utilisasi/vehicle-daily-modal";
import { WeeklyMatrix } from "@/components/utilisasi/weekly-matrix";
import {
  useDayCategories,
  useDeleteDayCategory,
  useUpsertDayCategory,
  useUtilisasi,
} from "@/hooks/use-utilisasi";
import { addDays, todayWIB } from "@/lib/day-category";
import { cn, exportCsv, formatNumber } from "@/lib/utils";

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
  const [tab, setTab] = useState("harian");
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

  const activePreset = useMemo(() => {
    if (!today) return null;
    const r30 = presetRange(30, today);
    const r7 = presetRange(7, today);
    const r90 = presetRange(90, today);
    if (start === r30.start && end === r30.end) return 30;
    if (start === r7.start && end === r7.end) return 7;
    if (start === r90.start && end === r90.end) return 90;
    return null;
  }, [start, end, today]);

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
      `${exportName}_${start}_${end}`,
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
      data.trips.map((t) => [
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
    if (!data) return 0;
    const ids = new Set<number>();
    for (const g of data.daily) for (const v of g.vehicles) ids.add(v.id_kendaraan);
    return ids.size;
  }, [data]);

  const tripCount = data?.trips.length ?? 0;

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

          <div className="flex w-full items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:w-auto sm:flex-wrap sm:pb-0">
            {[7, 30, 90].map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                className="shrink-0"
                variant={activePreset === n ? "default" : "outline"}
                disabled={!today}
                onClick={() => {
                  const r = presetRange(n, today);
                  setStart(r.start);
                  setEnd(r.end);
                }}
              >
                {n} hari
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              className="shrink-0"
              variant="outline"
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
          <CoverageBanner coverage={data.meta.coverage} />

          <Tabs value={tab} onValueChange={setTab}>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <TabsList className="h-auto w-full justify-start overflow-x-auto no-scrollbar sm:w-auto">
                <TabsTrigger value="harian" className="shrink-0">Harian</TabsTrigger>
                <TabsTrigger value="mingguan" className="shrink-0">Mingguan</TabsTrigger>
                <TabsTrigger value="bulanan" className="shrink-0">Bulanan</TabsTrigger>
                <TabsTrigger value="detail" className="shrink-0">Detail Ritase</TabsTrigger>
              </TabsList>

              {canManageCategories && tab === "harian" && (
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

            <TabsContent value="harian" className="mt-3 space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <p className="text-xs text-slate-400">
                  Klik nama kendaraan untuk melihat card muatan per hari. Klik sel tanggal untuk rincian Rit 1/2/3.
                </p>
                <p className="text-[11px] font-medium text-slate-400 sm:hidden">
                  Geser tabel ke samping untuk melihat tanggal lainnya →
                </p>
              </div>
              <DailyMatrix
                groups={data.daily}
                onDrill={setDrill}
                onVehicleClick={setVehicleDrill}
              />
              {canManageCategories && showEditor && (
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
            </TabsContent>

            <TabsContent value="mingguan" className="mt-3 space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <p className="text-xs text-slate-400">
                  Rata-rata per kategori hari: hanya ritase yang punya data metrik yang masuk penyebut.
                </p>
                <p className="text-[11px] font-medium text-slate-400 sm:hidden">
                  Geser tabel ke samping untuk melihat kategori lainnya →
                </p>
              </div>
              <WeeklyMatrix groups={data.weekly} onDrill={setDrill} />
            </TabsContent>

            <TabsContent value="bulanan" className="mt-3 space-y-3 sm:space-y-4">
              <div className="space-y-1">
                <p className="text-xs text-slate-400">
                  Rata-rata dari nilai mingguan yang berdata (minggu tanpa data tidak dihitung).
                </p>
                <p className="text-[11px] font-medium text-slate-400 sm:hidden">
                  Geser tabel ke samping untuk melihat bulan lainnya →
                </p>
              </div>
              <MonthlyMatrix groups={data.monthly} onDrill={setDrill} />
            </TabsContent>

            <TabsContent value="detail" className="mt-3">
              <TripTable trips={data.trips} />
            </TabsContent>
          </Tabs>
        </>
      )}

      <VehicleDailyModal
        vehicle={vehicleDrill}
        groups={data?.daily ?? []}
        onClose={() => setVehicleDrill(null)}
      />
      <VehicleCapacityModal
        open={showCapacityModal}
        onClose={() => setShowCapacityModal(false)}
      />
      <DrilldownModal target={drill} trips={data?.trips ?? []} onClose={() => setDrill(null)} />

      <p className="flex items-center gap-1.5 text-[10px] text-slate-400">
        <Gauge className="h-3 w-3" />
        Persentase = total muatan ÷ (kapasitas maks × jumlah ritase berdata) × 100. Status Optimal
        jika persentase berada di antara min/max dan 100%.
      </p>
    </div>
  );
}

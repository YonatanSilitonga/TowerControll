"use client";

import { useState, useMemo, useRef, useCallback } from "react";
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Store,
  Truck,
  User,
  X,
  ArrowUpDown,
  Filter,
  Building2,
  Package,
  Layers,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { useAllDriverPickupHistory, useTrackingMap } from "@/hooks/use-tracking";
import { useManifestPenjemputan } from "@/hooks/use-manifest-photos";
import { useDropperEntries } from "@/hooks/use-dropper";
import { getRitaseFromLog, RITASE_CONFIG } from "@/lib/ritase";
import type { DriverPickupLog, RiwayatPenjemputan } from "@/types/armada";
import type { DropperEntry } from "@/types/dropper";
import { cn } from "@/lib/utils";
import { swal } from "@/lib/swal";

/* ─────────────────────────────────────────────────────────────────────────────
 * Helpers
 * ───────────────────────────────────────────────────────────────────────────── */
function toWIBDateString(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatWIBTime(isoString: string): string {
  if (!isoString) return "--:--";
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return "--:--";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr + "T00:00:00+07:00");
  if (isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

type DateMode = "today" | "yesterday" | "custom";

/* ─────────────────────────────────────────────────────────────────────────────
 * Struktur Data Tunggal Gabungan (Unified Row)
 * ───────────────────────────────────────────────────────────────────────────── */
interface UnifiedRow {
  id: string;
  sourceType: "pickup" | "implan" | "dropper" | "gudang";
  timestamp: string;
  lokasi: string;
  driverOrPetugas: string;
  platOrCode: string;
  awb: number;
  koliJkt: number;
  koliSeg: number;
  koliBtn: number;
  totalKoli: number;
  ecerJkt: number;
  ecerSeg: number;
  ecerBtn: number;
  totalEcer: number;
  highValue: number;
  ritase: number;
  status: string;
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Badges
 * ───────────────────────────────────────────────────────────────────────────── */
function SourceBadge({ type }: { type: "pickup" | "implan" | "dropper" | "gudang" }) {
  if (type === "pickup") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">
        <Truck className="h-3 w-3" />
        Pickup
      </span>
    );
  }
  if (type === "dropper") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <Store className="h-3 w-3" />
        Dropper (TC)
      </span>
    );
  }
  if (type === "gudang") {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200">
        <Building2 className="h-3 w-3" />
        Gudang (Koor)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700 ring-1 ring-purple-200">
      <Building2 className="h-3 w-3" />
      Implan (Kapten)
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; cls: string }> = {
    selesai: {
      label: "Selesai",
      cls: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    },
    menuju_gudang: {
      label: "Menuju Gudang",
      cls: "bg-blue-50 text-blue-700 ring-blue-200",
    },
    sedang_menuju: {
      label: "Sedang Menuju",
      cls: "bg-amber-50 text-amber-700 ring-amber-200",
    },
    konfirmasi: {
      label: "Terkonfirmasi",
      cls: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    },
  };
  const cfg = map[status] ?? {
    label: status || "Selesai",
    cls: "bg-slate-50 text-slate-600 ring-slate-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1",
        cfg.cls
      )}
    >
      {cfg.label}
    </span>
  );
}

function RitaseBadge({ ritase }: { ritase: number }) {
  const cfg = RITASE_CONFIG[ritase as keyof typeof RITASE_CONFIG] ?? {
    label: `Ritase ${ritase}`,
  };
  const colorMap: Record<number, string> = {
    1: "bg-sky-50 text-sky-700 ring-sky-200",
    2: "bg-violet-50 text-violet-700 ring-violet-200",
    3: "bg-orange-50 text-orange-700 ring-orange-200",
    4: "bg-amber-50 text-amber-700 ring-amber-200",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1",
        colorMap[ritase] ?? "bg-slate-50 text-slate-600 ring-slate-200"
      )}
    >
      {cfg.label}
    </span>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Skeleton Row
 * ───────────────────────────────────────────────────────────────────────────── */
function SkeletonRows() {
  return (
    <>
      {Array.from({ length: 7 }).map((_, i) => (
        <tr key={i} className="animate-pulse border-b border-slate-100">
          <td className="px-3 py-3 text-center">
            <div className="mx-auto h-4 w-5 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3">
            <div className="h-4 w-12 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3">
            <div className="h-5 w-16 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3">
            <div className="h-4 w-28 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3">
            <div className="h-4 w-28 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3 text-right">
            <div className="ml-auto h-4 w-10 rounded bg-slate-100" />
          </td>
          <td colSpan={3} className="px-3 py-3 text-center">
            <div className="mx-auto h-4 w-16 rounded bg-slate-100" />
          </td>
          <td colSpan={3} className="px-3 py-3 text-center">
            <div className="mx-auto h-4 w-16 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3 text-center">
            <div className="mx-auto h-4 w-8 rounded bg-slate-100" />
          </td>
          <td className="px-3 py-3 text-center">
            <div className="mx-auto h-5 w-14 rounded-full bg-slate-100" />
          </td>
          <td className="px-3 py-3 text-center">
            <div className="mx-auto h-5 w-16 rounded-full bg-slate-100" />
          </td>
        </tr>
      ))}
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Summary Cards
 * ───────────────────────────────────────────────────────────────────────────── */
function SummaryCards({
  rows,
  isLoading,
}: {
  rows: UnifiedRow[];
  isLoading: boolean;
}) {
  const summary = useMemo(() => {
    let awb = 0;
    let koliJkt = 0;
    let koliSeg = 0;
    let koliBtn = 0;
    let ecerJkt = 0;
    let ecerSeg = 0;
    let ecerBtn = 0;
    let hv = 0;

    rows.forEach((r) => {
      awb += r.awb;
      koliJkt += r.koliJkt;
      koliSeg += r.koliSeg;
      koliBtn += r.koliBtn;
      ecerJkt += r.ecerJkt;
      ecerSeg += r.ecerSeg;
      ecerBtn += r.ecerBtn;
      hv += r.highValue;
    });

    const totalKoli = koliJkt + koliSeg + koliBtn;
    const totalEcer = ecerJkt + ecerSeg + ecerBtn;

    return {
      totalRows: rows.length,
      awb,
      totalKoli,
      koliJkt,
      koliSeg,
      koliBtn,
      totalEcer,
      ecerJkt,
      ecerSeg,
      ecerBtn,
      hv,
    };
  }, [rows]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className={cn(
              "animate-pulse rounded-xl border border-slate-100 bg-white p-3 sm:p-4 shadow-sm",
              i === 4 && "col-span-2 lg:col-span-1"
            )}
          >
            <div className="mb-2 h-3 w-16 rounded bg-slate-100" />
            <div className="h-7 w-12 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-5">
      {/* Total Sesi */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm">
        <div className="mb-1.5 sm:mb-2 flex items-center gap-2">
          <span className="rounded-lg bg-slate-100 p-1.5 text-slate-600 shrink-0">
            <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <span className="truncate text-[11px] sm:text-xs font-medium text-slate-500">Total Transaksi</span>
        </div>
        <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-slate-900">
          {summary.totalRows.toLocaleString("id-ID")}
        </p>
        <p className="mt-1 truncate text-[10px] sm:text-[11px] text-slate-400">Pickup + Implan + Dropper</p>
      </div>

      {/* Total AWB */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm">
        <div className="mb-1.5 sm:mb-2 flex items-center gap-2">
          <span className="rounded-lg bg-blue-50 p-1.5 text-blue-600 shrink-0">
            <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <span className="truncate text-[11px] sm:text-xs font-medium text-slate-500">Total AWB</span>
        </div>
        <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-blue-600">
          {summary.awb.toLocaleString("id-ID")}
        </p>
        <p className="mt-1 truncate text-[10px] sm:text-[11px] text-slate-400">Muatan Paket Toko</p>
      </div>

      {/* Total Koli */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm">
        <div className="mb-1.5 sm:mb-2 flex items-center gap-2">
          <span className="rounded-lg bg-purple-50 p-1.5 text-purple-600 shrink-0">
            <Package className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <span className="truncate text-[11px] sm:text-xs font-medium text-slate-500">Total Koli</span>
        </div>
        <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-purple-700">
          {summary.totalKoli.toLocaleString("id-ID")}
        </p>
        <p className="mt-1 truncate text-[10px] sm:text-[11px] tabular-nums text-slate-500">
          JKT <span className="font-semibold text-slate-700">{summary.koliJkt}</span> · SEG{" "}
          <span className="font-semibold text-slate-700">{summary.koliSeg}</span> · BTN{" "}
          <span className="font-semibold text-slate-700">{summary.koliBtn}</span>
        </p>
      </div>

      {/* Total Ecer */}
      <div className="rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm">
        <div className="mb-1.5 sm:mb-2 flex items-center gap-2">
          <span className="rounded-lg bg-emerald-50 p-1.5 text-emerald-600 shrink-0">
            <Store className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </span>
          <span className="truncate text-[11px] sm:text-xs font-medium text-slate-500">Total Ecer</span>
        </div>
        <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
          {summary.totalEcer.toLocaleString("id-ID")}
        </p>
        <p className="mt-1 truncate text-[10px] sm:text-[11px] tabular-nums text-slate-500">
          JKT <span className="font-semibold text-slate-700">{summary.ecerJkt}</span> · SEG{" "}
          <span className="font-semibold text-slate-700">{summary.ecerSeg}</span> · BTN{" "}
          <span className="font-semibold text-slate-700">{summary.ecerBtn}</span>
        </p>
      </div>

      {/* High Value */}
      <div className="col-span-2 lg:col-span-1 rounded-xl border border-slate-200/80 bg-white p-3 sm:p-4 shadow-sm">
        <div className="flex items-center justify-between lg:block">
          <div>
            <div className="mb-1 sm:mb-2 flex items-center gap-2">
              <span className="rounded-lg bg-amber-50 p-1.5 text-amber-600 shrink-0">
                <FileSpreadsheet className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </span>
              <span className="truncate text-[11px] sm:text-xs font-medium text-slate-500">High Value (HV)</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold tracking-tight tabular-nums text-amber-600">
              {summary.hv.toLocaleString("id-ID")}
            </p>
          </div>
          <p className="mt-1 text-[10px] sm:text-[11px] text-slate-400">Paket Bernilai Tinggi</p>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
 * Main Page
 * ───────────────────────────────────────────────────────────────────────────── */
export default function ExportExcelPage() {
  /* ---- Date States ---- */
  const todayStr = useMemo(() => toWIBDateString(new Date()), []);
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return toWIBDateString(d);
  }, []);

  const [dateMode, setDateMode] = useState<DateMode>("today");
  const [customDate, setCustomDate] = useState<string>(todayStr);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | "pickup" | "implan" | "dropper" | "gudang">("all");
  const [selectedRitase, setSelectedRitase] = useState<string>("all");
  const [sortAsc, setSortAsc] = useState<boolean>(true);
  const dateInputRef = useRef<HTMLInputElement>(null);

  /* ---- Tanggal aktif ---- */
  const activeDate = useMemo(() => {
    if (dateMode === "today") return todayStr;
    if (dateMode === "yesterday") return yesterdayStr;
    return customDate;
  }, [dateMode, customDate, todayStr, yesterdayStr]);

  /* ── 1. Fetch Data Pickup Driver ── */
  const pickupQueryParams = useMemo(
    () => ({
      start_date: activeDate,
      end_date: activeDate,
      tanggal: activeDate,
      limit: 1000,
    }),
    [activeDate]
  );
  const {
    data: rawPickupLogs = [],
    isLoading: isPickupLoading,
    isFetching: isPickupFetching,
    refetch: refetchPickup,
  } = useAllDriverPickupHistory(pickupQueryParams);

  /* ── 2. Fetch Data Implan Kapten ── */
  const {
    data: rawImplanData,
    isLoading: isImplanLoading,
    isFetching: isImplanFetching,
    refetch: refetchImplan,
  } = useManifestPenjemputan({ tanggal: activeDate });

  /* ── 2B. Fetch Data Dropper (Input Tower Control) ── */
  const {
    data: rawDropperEntries = [],
    isLoading: isDropperLoading,
    isFetching: isDropperFetching,
    refetch: refetchDropper,
  } = useDropperEntries(activeDate);

  /* ── 3. Data Live Map untuk Plat Nomor ── */
  const { data: mapData } = useTrackingMap();

  const driverPlatMap = useMemo(() => {
    const m = new Map<number, string>();
    for (const v of mapData?.vehicles ?? []) {
      if (v.id_driver && v.plat_nomor) {
        m.set(v.id_driver, v.plat_nomor);
      }
    }
    return m;
  }, [mapData]);

  const getPlatNomor = useCallback(
    (log: DriverPickupLog) => {
      if (log.plat_nomor && log.plat_nomor.trim() && log.plat_nomor !== "B8888WIS") {
        return log.plat_nomor;
      }
      if (log.id_user && driverPlatMap.has(log.id_user)) {
        return driverPlatMap.get(log.id_user)!;
      }
      const matchName = (mapData?.vehicles ?? []).find(
        (v) => v.nama_driver?.toLowerCase() === log.nama_driver?.toLowerCase()
      );
      if (matchName?.plat_nomor) return matchName.plat_nomor;
      return log.plat_nomor || "";
    },
    [driverPlatMap, mapData]
  );

  /* ── 4. Normalisasi dan Penggabungan Data ke 1 Array Tunggal ── */
  const unifiedRows = useMemo(() => {
    const list: UnifiedRow[] = [];

    // A. Masukkan Baris Pickup Driver (Hanya transaksi penjemputan riil toko seller)
    rawPickupLogs.forEach((p) => {
      const sellerStr = (p.asal_seller ?? "").trim();
      const sellerLower = sellerStr.toLowerCase();
      const statusLower = (p.status ?? "").trim().toLowerCase();
      const catatanLower = (p.catatan ?? "").trim().toLowerCase();

      // Filter: Abaikan semua log Gudang, kepulangan, atau perjalanan gudang
      const isGudangOrTravel =
        sellerLower === "gudang" ||
        sellerLower.includes("gudang") ||
        sellerLower.includes("perjalanan") ||
        sellerLower === "" ||
        statusLower === "selesai" ||
        statusLower === "kembali_ke_gudang" ||
        catatanLower.includes("gudang");

      if (isGudangOrTravel) {
        return; // Lewati, tidak perlu dimasukkan
      }

      list.push({
        id: `pickup-${p.id_log}`,
        sourceType: "pickup",
        timestamp: p.created_at || p.tanggal,
        lokasi: sellerStr,
        driverOrPetugas: p.nama_driver || "Driver Pickup",
        platOrCode: getPlatNomor(p),
        awb: p.jumlah_barang || 0,
        koliJkt: 0,
        koliSeg: 0,
        koliBtn: 0,
        totalKoli: p.koli || 0,
        ecerJkt: 0,
        ecerSeg: 0,
        ecerBtn: 0,
        totalEcer: p.ecer || 0,
        highValue: p.high_value || 0,
        ritase: getRitaseFromLog(p),
        status: p.status,
      });
    });

    // B. Masukkan Baris Implan Kapten (Abaikan jika lokasi adalah Gudang)
    const implanRiwayat = rawImplanData?.riwayat ?? [];
    implanRiwayat.forEach((imp: RiwayatPenjemputan) => {
      const lokasiStr = (imp.nama_lokasi ?? "").trim();
      const lokasiLower = lokasiStr.toLowerCase();

      if (lokasiStr === "") {
        return;
      }
      const isGudang = lokasiLower === "gudang" || lokasiLower.includes("gudang");

      const koliJ = imp.koli_jkt ?? 0;
      const koliS = imp.koli_seg ?? 0;
      const koliB = imp.koli_btn ?? 0;
      const ecerJ = imp.ecer_jkt ?? 0;
      const ecerS = imp.ecer_seg ?? 0;
      const ecerB = imp.ecer_btn ?? 0;

      list.push({
        id: `${isGudang ? "gudang" : "implan"}-${imp.id}`,
        sourceType: isGudang ? "gudang" : "implan",
        timestamp: imp.created_at || imp.tanggal,
        lokasi: lokasiStr || "Titik Implan",
        driverOrPetugas: imp.nama_driver || "Kapten",
        platOrCode: imp.kode_ritase || "Line Haul",
        awb: imp.jumlah_awb || 0,
        koliJkt: koliJ,
        koliSeg: koliS,
        koliBtn: koliB,
        totalKoli: koliJ + koliS + koliB || imp.total_koli || 0,
        ecerJkt: ecerJ,
        ecerSeg: ecerS,
        ecerBtn: ecerB,
        totalEcer: ecerJ + ecerS + ecerB || imp.total_ecer || 0,
        highValue: imp.total_hv || 0,
        ritase: imp.ritase_ke || 1,
        status: "selesai",
      });
    });

    // C. Masukkan Baris Dropper (Input Tower Control)
    rawDropperEntries.forEach((d: DropperEntry) => {
      const lokasiStr = (d.nama_seller ?? "").trim() || d.kode_seller || "Seller Dropper";
      if (lokasiStr.toLowerCase().includes("gudang")) {
        return;
      }

      list.push({
        id: `dropper-${d.id}`,
        sourceType: "dropper",
        timestamp: d.created_at || d.tanggal,
        lokasi: lokasiStr,
        driverOrPetugas: "Tower Control",
        platOrCode: d.kode_seller || (d.jenis_ritase ? d.jenis_ritase.toUpperCase() : "Dropper"),
        awb: d.jumlah_awb || 0,
        koliJkt: 0,
        koliSeg: 0,
        koliBtn: 0,
        totalKoli: 0,
        ecerJkt: 0,
        ecerSeg: 0,
        ecerBtn: 0,
        totalEcer: 0,
        highValue: d.jumlah_awb_hv || 0,
        ritase: d.ritase_ke || 1,
        status: "selesai",
      });
    });

    return list;
  }, [rawPickupLogs, rawImplanData, rawDropperEntries, getPlatNomor]);

  /* ── 5. Filtering & Sorting ── */
  const filteredRows = useMemo(() => {
    // Pastikan hanya data Gudang dari sumber Gudang (Koor) yang tampil
    let result = unifiedRows.filter(
      (r) =>
        r.lokasi.trim() !== "" &&
        (r.sourceType === "gudang" || !r.lokasi.toLowerCase().includes("gudang"))
    );

    // Filter Kategori (Pickup / Implan)
    if (categoryFilter !== "all") {
      result = result.filter((r) => r.sourceType === categoryFilter);
    }

    // Filter Ritase
    if (selectedRitase !== "all") {
      const ritTarget = parseInt(selectedRitase, 10);
      result = result.filter((r) => r.ritase === ritTarget);
    }

    // Search query
    const q = search.trim().toLowerCase();
    if (q) {
      result = result.filter(
        (r) =>
          r.lokasi.toLowerCase().includes(q) ||
          r.driverOrPetugas.toLowerCase().includes(q) ||
          r.platOrCode.toLowerCase().includes(q)
      );
    }

    // Sort kronologis jam
    return [...result].sort((a, b) => {
      const timeA = new Date(a.timestamp).getTime();
      const timeB = new Date(b.timestamp).getTime();
      return sortAsc ? timeA - timeB : timeB - timeA;
    });
  }, [unifiedRows, categoryFilter, selectedRitase, search, sortAsc]);

  /* ---- Navigasi Tanggal ---- */
  function shiftDate(dir: 1 | -1) {
    const base = dateMode === "today" ? todayStr : dateMode === "yesterday" ? yesterdayStr : customDate;
    const d = new Date(base + "T00:00:00+07:00");
    d.setDate(d.getDate() + dir);
    const next = toWIBDateString(d);
    setCustomDate(next);
    setDateMode("custom");
  }

  const customLabel = useMemo(
    () =>
      dateMode === "custom"
        ? new Intl.DateTimeFormat("id-ID", {
            timeZone: "Asia/Jakarta",
            day: "numeric",
            month: "short",
          }).format(new Date(customDate + "T00:00:00+07:00"))
        : "Tanggal",
    [dateMode, customDate]
  );

  const isLoading = isPickupLoading || isImplanLoading || isDropperLoading;
  const isFetching = isPickupFetching || isImplanFetching || isDropperFetching;

  const handleRefresh = () => {
    refetchPickup();
    refetchImplan();
    refetchDropper();
  };

  /* ── 6. Logika Ekspor ke Excel (.xls) ── */
  const handleExportExcel = () => {
    if (filteredRows.length === 0) {
      swal.error("Tidak Ada Data", "Tidak ada baris data untuk diekspor pada tanggal atau filter yang dipilih.");
      return;
    }

    const tglDisplay = formatDisplayDate(activeDate);
    const exportTime = new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date());

    const totalAwb = filteredRows.reduce((s, r) => s + r.awb, 0);
    const totalKoliJkt = filteredRows.reduce((s, r) => s + r.koliJkt, 0);
    const totalKoliSeg = filteredRows.reduce((s, r) => s + r.koliSeg, 0);
    const totalKoliBtn = filteredRows.reduce((s, r) => s + r.koliBtn, 0);
    const sumKoli = totalKoliJkt + totalKoliSeg + totalKoliBtn;

    const totalEcerJkt = filteredRows.reduce((s, r) => s + r.ecerJkt, 0);
    const totalEcerSeg = filteredRows.reduce((s, r) => s + r.ecerSeg, 0);
    const totalEcerBtn = filteredRows.reduce((s, r) => s + r.ecerBtn, 0);
    const sumEcer = totalEcerJkt + totalEcerSeg + totalEcerBtn;

    const totalHv = filteredRows.reduce((s, r) => s + r.highValue, 0);

    const rowsHtml = filteredRows
      .map(
        (r, idx) => `
        <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;">${idx + 1}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;font-family:monospace;font-weight:bold;">${formatWIBTime(r.timestamp)}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;">${
            r.sourceType === "pickup"
              ? "Pickup Driver"
              : r.sourceType === "implan"
                ? "Implan (Kapten)"
                : r.sourceType === "gudang"
                  ? "Gudang (Koor)"
                  : "Dropper (Tower Control)"
          }</td>
          <td style="padding:6px 10px;border:1px solid #cbd5e1;font-weight:bold;color:#0f172a;">${r.lokasi}</td>
          <td style="padding:6px 10px;border:1px solid #cbd5e1;">${r.driverOrPetugas}</td>
          <td style="padding:6px 8px;border:1px solid #cbd5e1;text-align:center;">${r.platOrCode || "-"}</td>
          <td style="text-align:right;padding:6px 10px;border:1px solid #cbd5e1;font-weight:bold;color:#1e3a8a;">${r.awb > 0 ? r.awb : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;color:#1e40af;">${r.koliJkt > 0 ? r.koliJkt : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;color:#1e40af;">${r.koliSeg > 0 ? r.koliSeg : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;color:#1e40af;">${r.koliBtn > 0 ? r.koliBtn : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;color:#065f46;">${r.ecerJkt > 0 ? r.ecerJkt : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;color:#065f46;">${r.ecerSeg > 0 ? r.ecerSeg : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;color:#065f46;">${r.ecerBtn > 0 ? r.ecerBtn : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;font-weight:bold;color:${r.highValue > 0 ? '#b45309' : '#94a3b8'};">${r.highValue > 0 ? r.highValue : 0}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;">Ritase ${r.ritase}</td>
          <td style="text-align:center;padding:6px;border:1px solid #cbd5e1;">${r.status}</td>
        </tr>`
      )
      .join("");

    const excelTemplate = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8"/>
        <!--[if gte mso 9]>
        <xml>
          <x:ExcelWorkbook>
            <x:ExcelWorksheets>
              <x:ExcelWorksheet>
                <x:Name>Rekap Operasional</x:Name>
                <x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions>
              </x:ExcelWorksheet>
            </x:ExcelWorksheets>
          </x:ExcelWorkbook>
        </xml>
        <![endif]-->
        <style>
          th { font-family: Calibri, sans-serif; }
          td { font-family: Calibri, sans-serif; font-size: 11pt; }
        </style>
      </head>
      <body>
        <table border="0" style="margin-bottom:12px;">
          <tr>
            <td colspan="16" style="font-size:16pt;font-weight:bold;color:#0c1e3a;text-align:center;padding:8px 0;">
              PT SENTRAL LOGISTIK BERSAMA - TOWER CONTROL
            </td>
          </tr>
          <tr>
            <td colspan="16" style="font-size:12pt;font-weight:bold;color:#334155;text-align:center;">
              REKAPITULASI DATA OPERASIONAL (PICKUP, IMPLAN &amp; DROPPER)
            </td>
          </tr>
          <tr>
            <td colspan="16" style="font-size:10pt;color:#64748b;text-align:center;padding-bottom:10px;">
              Tanggal: <strong>${tglDisplay}</strong> | Diekspor pada: ${exportTime} WIB
            </td>
          </tr>
        </table>

        <!-- Ringkasan KPI -->
        <table border="1" style="border-collapse:collapse;margin-bottom:15px;">
          <tr style="background:#f1f5f9;font-weight:bold;font-size:10pt;">
            <td style="padding:6px 10px;background:#e2e8f0;">Total Transaksi</td>
            <td style="padding:6px 10px;background:#dbeafe;">Total AWB</td>
            <td style="padding:6px 10px;background:#ede9fe;">Total Koli</td>
            <td style="padding:6px 10px;background:#ede9fe;">Koli JKT</td>
            <td style="padding:6px 10px;background:#ede9fe;">Koli SEG</td>
            <td style="padding:6px 10px;background:#ede9fe;">Koli BTN</td>
            <td style="padding:6px 10px;background:#dcfce7;">Total Ecer</td>
            <td style="padding:6px 10px;background:#dcfce7;">Ecer JKT</td>
            <td style="padding:6px 10px;background:#dcfce7;">Ecer SEG</td>
            <td style="padding:6px 10px;background:#dcfce7;">Ecer BTN</td>
            <td style="padding:6px 10px;background:#fef3c7;">Total HV</td>
          </tr>
          <tr style="text-align:center;font-weight:bold;">
            <td style="padding:6px 10px;">${filteredRows.length} Baris</td>
            <td style="padding:6px 10px;color:#2563eb;">${totalAwb.toLocaleString("id-ID")}</td>
            <td style="padding:6px 10px;color:#6d28d9;">${sumKoli.toLocaleString("id-ID")}</td>
            <td style="padding:6px 10px;">${totalKoliJkt}</td>
            <td style="padding:6px 10px;">${totalKoliSeg}</td>
            <td style="padding:6px 10px;">${totalKoliBtn}</td>
            <td style="padding:6px 10px;color:#15803d;">${sumEcer.toLocaleString("id-ID")}</td>
            <td style="padding:6px 10px;">${totalEcerJkt}</td>
            <td style="padding:6px 10px;">${totalEcerSeg}</td>
            <td style="padding:6px 10px;">${totalEcerBtn}</td>
            <td style="padding:6px 10px;color:#b45309;">${totalHv}</td>
          </tr>
        </table>

        <!-- Tabel Utama -->
        <table border="1" style="border-collapse:collapse;">
          <thead>
            <tr style="background:#0c1e3a;color:#ffffff;font-size:11pt;">
              <th rowspan="2" style="padding:8px 6px;border:1px solid #475569;">#</th>
              <th rowspan="2" style="padding:8px;border:1px solid #475569;">Jam (WIB)</th>
              <th rowspan="2" style="padding:8px;border:1px solid #475569;">Kategori</th>
              <th rowspan="2" style="padding:8px 12px;border:1px solid #475569;">Toko / Lokasi</th>
              <th rowspan="2" style="padding:8px 12px;border:1px solid #475569;">Driver / Petugas</th>
              <th rowspan="2" style="padding:8px 10px;border:1px solid #475569;">Plat / Kode</th>
              <th rowspan="2" style="padding:8px 10px;border:1px solid #475569;">Jumlah AWB</th>
              <th colspan="3" style="padding:6px;border:1px solid #475569;background:#1e1b4b;text-align:center;">MUATAN KOLI</th>
              <th colspan="3" style="padding:6px;border:1px solid #475569;background:#064e3b;text-align:center;">MUATAN ECER</th>
              <th rowspan="2" style="padding:8px;border:1px solid #475569;">High Value (HV)</th>
              <th rowspan="2" style="padding:8px;border:1px solid #475569;">Ritase</th>
              <th rowspan="2" style="padding:8px;border:1px solid #475569;">Status</th>
            </tr>
            <tr style="background:#0f274a;color:#ffffff;font-size:10pt;">
              <th style="padding:6px;border:1px solid #475569;background:#2e1065;text-align:center;">JKT</th>
              <th style="padding:6px;border:1px solid #475569;background:#2e1065;text-align:center;">SEG</th>
              <th style="padding:6px;border:1px solid #475569;background:#2e1065;text-align:center;">BTN</th>
              <th style="padding:6px;border:1px solid #475569;background:#065f46;text-align:center;">JKT</th>
              <th style="padding:6px;border:1px solid #475569;background:#065f46;text-align:center;">SEG</th>
              <th style="padding:6px;border:1px solid #475569;background:#065f46;text-align:center;">BTN</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
          <tfoot>
            <tr style="background:#f1f5f9;font-weight:bold;border-top:2px solid #0c1e3a;">
              <td colspan="6" style="padding:8px 12px;text-align:right;border:1px solid #cbd5e1;">TOTAL KESELURUHAN:</td>
              <td style="padding:8px;text-align:right;border:1px solid #cbd5e1;color:#2563eb;">${totalAwb.toLocaleString("id-ID")}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#6d28d9;">${totalKoliJkt}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#6d28d9;">${totalKoliSeg}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#6d28d9;">${totalKoliBtn}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#15803d;">${totalEcerJkt}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#15803d;">${totalEcerSeg}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#15803d;">${totalEcerBtn}</td>
              <td style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#b45309;">${totalHv}</td>
              <td colspan="2" style="padding:8px;text-align:center;border:1px solid #cbd5e1;color:#64748b;">${filteredRows.length} Transaksi</td>
            </tr>
          </tfoot>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\uFEFF" + excelTemplate], {
      type: "application/vnd.ms-excel;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Rekap_Operasional_${activeDate}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    swal.success(
      "Berhasil Diekspor",
      `Sebanyak ${filteredRows.length} data operasional tanggal ${activeDate} berhasil diunduh ke Excel (.xls).`
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 pb-16">
      {/* ── Page Header ── */}
      <PageHeader
        title="Export Excel"
        description="Laporan rekapitulasi data gabungan Pickup Driver, Implan Kapten, dan Dropper (Tower Control) dalam satu tampilan terpadu."
        crumbs={[{ label: "Export Excel" }]}
        actions={
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={filteredRows.length === 0}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 active:scale-[0.98] transition-all disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FileSpreadsheet className="h-4 w-4" />
            <span>Ekspor Excel ({filteredRows.length})</span>
          </button>
        }
      />

      {/* ── Filter & Navigation Bar ── */}
      <div className="space-y-2.5 sm:space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:px-4 sm:py-3 shadow-sm">
        {/* Baris 1: Periode Tanggal + Indikator Tanggal Aktif */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-1.5">
            {/* Header Tanggal ringkas di mobile (< md) */}
            <div className="flex items-center justify-between gap-2 md:hidden">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Periode
              </span>
              <span className="truncate rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                {formatDisplayDate(activeDate)}
              </span>
            </div>

            {/* Segmented Date Controls — 1 baris penuh rapi di mobile, ringkas di desktop */}
            <div className="flex w-full items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 md:w-auto">
              <button
                type="button"
                onClick={() => shiftDate(-1)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-slate-800 hover:shadow-xs transition-all"
                title="Tanggal sebelumnya"
                aria-label="Tanggal sebelumnya"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="grid min-w-0 flex-1 grid-cols-3 gap-1 sm:flex sm:flex-none">
                <button
                  type="button"
                  onClick={() => setDateMode("today")}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] sm:px-3 sm:text-xs font-semibold whitespace-nowrap transition-all",
                    dateMode === "today"
                      ? "bg-[#0c1e3a] text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-800"
                  )}
                >
                  Hari Ini
                </button>

                <button
                  type="button"
                  onClick={() => setDateMode("yesterday")}
                  className={cn(
                    "rounded-md px-2 py-1 text-[11px] sm:px-3 sm:text-xs font-semibold whitespace-nowrap transition-all",
                    dateMode === "yesterday"
                      ? "bg-[#0c1e3a] text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-800"
                  )}
                >
                  Kemarin
                </button>

                <div
                  onClick={() => {
                    const el = dateInputRef.current;
                    if (!el) return;
                    try {
                      if ("showPicker" in HTMLInputElement.prototype) {
                        el.showPicker();
                      } else {
                        el.focus();
                      }
                    } catch {
                      el.focus();
                    }
                  }}
                  className={cn(
                    "relative flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1 text-[11px] sm:px-3 sm:text-xs font-semibold whitespace-nowrap transition-all",
                    dateMode === "custom"
                      ? "bg-[#0c1e3a] text-white shadow-xs"
                      : "text-slate-600 hover:bg-white hover:text-slate-800"
                  )}
                >
                  <CalendarDays className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                  <span className="truncate">{customLabel}</span>
                  <input
                    ref={dateInputRef}
                    type="date"
                    value={customDate}
                    max={todayStr}
                    onChange={(e) => {
                      if (e.target.value) {
                        setCustomDate(e.target.value);
                        setDateMode("custom");
                      }
                    }}
                    aria-label="Pilih tanggal kustom"
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => shiftDate(1)}
                disabled={activeDate >= todayStr}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-white hover:text-slate-800 hover:shadow-xs transition-all disabled:cursor-not-allowed disabled:opacity-30"
                title="Tanggal berikutnya"
                aria-label="Tanggal berikutnya"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Label Tanggal Aktif (Tablet & Desktop) */}
          <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 shrink-0">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span className="font-semibold text-slate-800">{formatDisplayDate(activeDate)}</span>
          </div>
        </div>

        <div className="h-px bg-slate-100" />

        {/* Baris 2: Kategori, Ritase, Search + Segarkan */}
        <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:flex-1">
            {/* Filter Kategori: 5 segmented buttons (Semua / Pickup / Implan / Gudang / Dropper) */}
            <div className="grid w-full grid-cols-5 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs sm:flex sm:w-auto">
              <span className="hidden items-center gap-1 px-1.5 text-[11px] font-bold text-slate-400 sm:inline-flex">
                <Filter className="h-3 w-3" />
                Sumber:
              </span>
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "pickup", label: "Pickup" },
                  { id: "implan", label: "Implan" },
                  { id: "gudang", label: "Gudang" },
                  { id: "dropper", label: "Dropper" },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-all",
                    categoryFilter === cat.id
                      ? "bg-white text-slate-900 shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Filter Ritase: 5 segmented buttons rapi 1 baris di mobile */}
            <div className="grid w-full grid-cols-5 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs sm:flex sm:w-auto">
              <span className="hidden px-1.5 text-[11px] font-bold text-slate-400 sm:inline">
                Ritase:
              </span>
              {[
                { id: "all", short: "Semua", full: "Semua" },
                { id: "1", short: "R1", full: "Rit 1" },
                { id: "2", short: "R2", full: "Rit 2" },
                { id: "3", short: "R3", full: "Rit 3" },
                { id: "4", short: "R4", full: "Rit 4" },
              ].map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setSelectedRitase(r.id)}
                  className={cn(
                    "rounded-md px-1.5 py-1.5 sm:px-2.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-all",
                    selectedRitase === r.id
                      ? "bg-white text-slate-900 shadow-xs font-bold"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  <span className="sm:hidden">{r.short}</span>
                  <span className="hidden sm:inline">{r.full}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Search Input + Refresh selalu sejajar 1 baris */}
          <div className="flex w-full items-center gap-2 lg:w-auto lg:min-w-[290px]">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari toko, driver, atau kapten…"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-8 text-xs text-slate-700 placeholder-slate-400 outline-none focus:border-[#0c1e3a] focus:bg-white focus:ring-2 focus:ring-slate-100 transition-all"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isFetching}
              title="Sinkronisasi Data Terbaru"
              aria-label="Segarkan data"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 sm:px-3 text-xs font-semibold text-slate-600 shadow-2xs hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin text-blue-600")} />
              <span className="hidden sm:inline">Segarkan</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <SummaryCards rows={filteredRows} isLoading={isLoading} />

      {/* ── TABEL GABUNGAN PICKUP & IMPLAN (KAPTEN) ── */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Table Header Info */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700">
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>Tabel Rekapitulasi Terpadu (Pickup, Implan &amp; Dropper)</span>
            {!isLoading && (
              <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">
                {filteredRows.length} baris
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredRows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 transition-colors disabled:cursor-not-allowed disabled:opacity-40"
              title="Unduh laporan Excel (.xls) terformat lengkap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Ekspor Excel (.xls)</span>
            </button>
            <span className="hidden text-slate-300 sm:inline">•</span>
            <button
              type="button"
              onClick={() => setSortAsc(!sortAsc)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs hover:bg-slate-50 hover:text-slate-900 transition-colors"
            >
              <ArrowUpDown className="h-3 w-3" />
              <span>{sortAsc ? "Awal → Akhir" : "Akhir → Awal"}</span>
            </button>
            <div className="hidden items-center gap-1 text-slate-400 sm:flex">
              <Clock className="h-3.5 w-3.5" />
              <span>WIB (UTC+7)</span>
            </div>
          </div>
        </div>

        {/* Scroll Wrapper */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] border-collapse text-xs">
            <thead>
              {/* Row 1: Header Grup */}
              <tr className="border-b border-slate-700 bg-[#0c1e3a] text-white">
                <th rowSpan={2} className="w-10 px-3 py-2 text-center border-r border-slate-700/60 font-semibold">
                  #
                </th>
                <th rowSpan={2} className="px-3 py-2 text-left border-r border-slate-700/60 font-semibold">
                  <button
                    onClick={() => setSortAsc(!sortAsc)}
                    className="inline-flex items-center gap-1 text-white hover:text-slate-200"
                  >
                    <Clock className="h-3.5 w-3.5 opacity-70" />
                    <span>Jam</span>
                    <ArrowUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </th>
                <th rowSpan={2} className="px-3 py-2 text-left border-r border-slate-700/60 font-semibold">
                  Kategori
                </th>
                <th rowSpan={2} className="px-3 py-2 text-left border-r border-slate-700/60 font-semibold">
                  Toko / Lokasi
                </th>
                <th rowSpan={2} className="px-3 py-2 text-left border-r border-slate-700/60 font-semibold">
                  Driver / Petugas
                </th>
                <th rowSpan={2} className="px-3 py-2 text-right border-r border-slate-700/60 font-semibold">
                  AWB
                </th>

                {/* Sub-Header Group: KOLI */}
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-slate-700/60 bg-blue-950/70 font-semibold uppercase tracking-wider text-[11px] text-blue-200">
                  Muatan Koli
                </th>

                {/* Sub-Header Group: ECER */}
                <th colSpan={3} className="px-2 py-1.5 text-center border-r border-slate-700/60 bg-emerald-950/70 font-semibold uppercase tracking-wider text-[11px] text-emerald-200">
                  Muatan Ecer
                </th>

                <th rowSpan={2} className="px-3 py-2 text-center border-r border-slate-700/60 font-semibold">
                  HV
                </th>
                <th rowSpan={2} className="px-3 py-2 text-center border-r border-slate-700/60 font-semibold">
                  Ritase
                </th>
                <th rowSpan={2} className="px-3 py-2 text-center font-semibold">
                  Status
                </th>
              </tr>

              {/* Row 2: Sub-Kolom Koli & Ecer */}
              <tr className="border-b border-slate-200 bg-[#0c1e3a]/95 text-slate-200 text-[11px]">
                {/* Koli sub-cols */}
                <th className="px-2.5 py-1 text-center bg-blue-950/50 border-r border-slate-700/40">JKT</th>
                <th className="px-2.5 py-1 text-center bg-blue-950/50 border-r border-slate-700/40">SEG</th>
                <th className="px-2.5 py-1 text-center bg-blue-950/50 border-r border-slate-700/60">BTN</th>

                {/* Ecer sub-cols */}
                <th className="px-2.5 py-1 text-center bg-emerald-950/50 border-r border-slate-700/40">JKT</th>
                <th className="px-2.5 py-1 text-center bg-emerald-950/50 border-r border-slate-700/40">SEG</th>
                <th className="px-2.5 py-1 text-center bg-emerald-950/50 border-r border-slate-700/60">BTN</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <SkeletonRows />
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-16 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <FileSpreadsheet className="h-10 w-10 text-slate-200" />
                      <div>
                        <p className="font-semibold text-slate-600">
                          {search || categoryFilter !== "all" || selectedRitase !== "all"
                            ? "Tidak ada data yang sesuai filter"
                            : "Belum ada transaksi pickup atau implan"}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {search || categoryFilter !== "all" || selectedRitase !== "all"
                            ? "Coba ubah kata kunci pencarian atau sesuaikan filter kategori/ritase"
                            : `Tidak ditemukan catatan muatan pada ${formatDisplayDate(activeDate)}`}
                        </p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRows.map((r, idx) => {
                  return (
                    <tr
                      key={r.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      {/* Nomor */}
                      <td className="px-3 py-2.5 text-center font-medium text-slate-400 border-r border-slate-100">
                        {idx + 1}
                      </td>

                      {/* Jam */}
                      <td className="px-3 py-2.5 font-mono font-semibold text-slate-800 whitespace-nowrap border-r border-slate-100">
                        {formatWIBTime(r.timestamp)}
                      </td>

                      {/* Kategori */}
                      <td className="px-3 py-2.5 whitespace-nowrap border-r border-slate-100">
                        <SourceBadge type={r.sourceType} />
                      </td>

                      {/* Toko / Lokasi */}
                      <td className="px-3 py-2.5 font-semibold text-slate-800 border-r border-slate-100">
                        <span>{r.lokasi}</span>
                      </td>

                      {/* Driver / Petugas */}
                      <td className="px-3 py-2.5 border-r border-slate-100">
                        <div>
                          <p className="font-semibold text-slate-800">{r.driverOrPetugas}</p>
                          {r.platOrCode && (
                            <p className="text-[10px] text-slate-500">{r.platOrCode}</p>
                          )}
                        </div>
                      </td>

                      {/* AWB */}
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-slate-900 border-r border-slate-100">
                        {r.awb === 0 ? (
                          <span className="text-slate-300 font-normal">-</span>
                        ) : (
                          r.awb.toLocaleString("id-ID")
                        )}
                      </td>

                      {/* Koli JKT */}
                      <td className="px-2.5 py-2.5 text-center tabular-nums border-r border-slate-100">
                        {r.koliJkt > 0 ? (
                          <span className="font-bold text-blue-700">{r.koliJkt}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Koli SEG */}
                      <td className="px-2.5 py-2.5 text-center tabular-nums border-r border-slate-100">
                        {r.koliSeg > 0 ? (
                          <span className="font-bold text-blue-700">{r.koliSeg}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Koli BTN */}
                      <td className="px-2.5 py-2.5 text-center tabular-nums border-r border-slate-100">
                        {r.koliBtn > 0 ? (
                          <span className="font-bold text-blue-700">{r.koliBtn}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Ecer JKT */}
                      <td className="px-2.5 py-2.5 text-center tabular-nums border-r border-slate-100">
                        {r.ecerJkt > 0 ? (
                          <span className="font-bold text-emerald-700">{r.ecerJkt}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Ecer SEG */}
                      <td className="px-2.5 py-2.5 text-center tabular-nums border-r border-slate-100">
                        {r.ecerSeg > 0 ? (
                          <span className="font-bold text-emerald-700">{r.ecerSeg}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Ecer BTN */}
                      <td className="px-2.5 py-2.5 text-center tabular-nums border-r border-slate-100">
                        {r.ecerBtn > 0 ? (
                          <span className="font-bold text-emerald-700">{r.ecerBtn}</span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* High Value (HV) */}
                      <td className="px-3 py-2.5 text-center border-r border-slate-100">
                        {r.highValue > 0 ? (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                            {r.highValue} HV
                          </span>
                        ) : (
                          <span className="text-slate-300">-</span>
                        )}
                      </td>

                      {/* Ritase */}
                      <td className="px-3 py-2.5 text-center whitespace-nowrap border-r border-slate-100">
                        <RitaseBadge ritase={r.ritase} />
                      </td>

                      {/* Status */}
                      <td className="px-3 py-2.5 text-center whitespace-nowrap">
                        <StatusBadge status={r.status} />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer Summary */}
        {!isLoading && filteredRows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
            <span>
              Menampilkan <span className="font-semibold text-slate-700">{filteredRows.length}</span> baris data terpadu
            </span>
            <div className="flex items-center gap-4 text-slate-600">
              <span>
                Total AWB:{" "}
                <strong className="text-slate-900">
                  {filteredRows.reduce((s, r) => s + r.awb, 0).toLocaleString("id-ID")}
                </strong>
              </span>
              <span>•</span>
              <span>
                Total Koli:{" "}
                <strong className="text-purple-700">
                  {filteredRows.reduce((s, r) => s + r.totalKoli, 0).toLocaleString("id-ID")}
                </strong>
              </span>
              <span>•</span>
              <span>
                Total Ecer:{" "}
                <strong className="text-emerald-700">
                  {filteredRows.reduce((s, r) => s + r.totalEcer, 0).toLocaleString("id-ID")}
                </strong>
              </span>
              <span>•</span>
              <span>
                Total HV:{" "}
                <strong className="text-amber-700">
                  {filteredRows.reduce((s, r) => s + r.highValue, 0)}
                </strong>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

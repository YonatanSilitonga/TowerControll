"use client";

import { WhatsAppContact } from "@/components/armada/whatsapp-contact";
import { useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, RotateCcw, Calendar, Clock, X, User, MapPin } from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { useRitase, useDriver } from "@/hooks/use-armada";
import { cn, formatDateDMY } from "@/lib/utils";
import { isRitaseExpired } from "@/lib/constants";
import type { Ritase } from "@/types/armada";

export default function RitasePage() {
  const { data, isLoading } = useRitase();
  const { data: contactDrivers } = useDriver();
  const router = useRouter();

  // ── Date Filter State Terstandarisasi ──
  const getWIBDate = (d: Date = new Date()) => {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  };

  const todayStr = getWIBDate(new Date());
  const [dateMode, setDateMode] = useState<"today" | "all" | "custom">("today");
  const [customDate, setCustomDate] = useState<string>(todayStr);
  const customDateInputRef = useRef<HTMLInputElement>(null);

  const customDateLabel = useMemo(() => {
    const parts = customDate.split("-");
    return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : customDate;
  }, [customDate]);

  const activeDateRange = useMemo<{
    mode: string;
    startDate?: string;
    endDate?: string;
    label: string;
  }>(() => {
    if (dateMode === "all") {
      return { mode: "all", label: "Semua Waktu" };
    }

    if (dateMode === "today") {
      return {
        mode: "today",
        startDate: todayStr,
        endDate: todayStr,
        label: `Hari Ini (${todayStr})`,
      };
    }

    return {
      mode: "custom",
      startDate: customDate,
      endDate: customDate,
      label: `Tanggal (${customDate})`,
    };
  }, [dateMode, customDate, todayStr]);

  // ── Search & Filter State ──
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [jenisFilter, setJenisFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
  const [dropPointFilter, setDropPointFilter] = useState("all");

  // ── Unique values for dropdowns ──
  const uniqueDrivers = useMemo(
    () => [...new Set((data ?? []).map((r) => r.nama_driver))].filter(Boolean).sort(),
    [data],
  );
  const uniqueDropPoints = useMemo(
    () => [...new Set((data ?? []).map((r) => r.nama_drop_point).filter(Boolean))].sort(),
    [data],
  );

  // ── Filter tanpa status (basis untuk status counts) ──
  const filteredBase = useMemo(
    () =>
      (data ?? [])
        .filter((r) => {
          if (!searchQuery.trim()) return true;
          const q = searchQuery.toLowerCase();
          return (
            (r.kode_ritase ?? "").toLowerCase().includes(q) ||
            (r.nama_driver ?? "").toLowerCase().includes(q) ||
            (r.plat_nomor ?? "").toLowerCase().includes(q)
          );
        })
        .filter((r) => {
          if (activeDateRange.mode === "all" || !activeDateRange.startDate || !activeDateRange.endDate) {
            return true;
          }
          const tgl = (r.tanggal ?? "").slice(0, 10);
          if (!tgl) return false;
          return tgl >= activeDateRange.startDate && tgl <= activeDateRange.endDate;
        })
        .filter((r) => jenisFilter === "all" || (r.jenis_ritase ?? "outgoing") === jenisFilter)
        .filter((r) => driverFilter === "all" || r.nama_driver === driverFilter)
        .filter((r) => dropPointFilter === "all" || r.nama_drop_point === dropPointFilter),
    [data, searchQuery, activeDateRange, jenisFilter, driverFilter, dropPointFilter],
  );

  // ── Status options (dinamis dari filteredBase) ──
  const statusOptions = useMemo(() => [
    { value: "all",          label: "Semua",        count: filteredBase.length },
    { value: "direncanakan", label: "Direncanakan",  count: filteredBase.filter((r) => r.status === "direncanakan").length },
    { value: "berjalan",     label: "Berjalan",      count: filteredBase.filter((r) => r.status === "berjalan").length },
    { value: "selesai",      label: "Selesai",       count: filteredBase.filter((r) => r.status === "selesai").length },
  ], [filteredBase]);

  // ── Rows final (filteredBase + status) ──
  const rows = useMemo(
    () => filteredBase.filter((r) => statusFilter === "all" || r.status === statusFilter),
    [filteredBase, statusFilter],
  );

  const hasFilter =
    searchQuery ||
    dateMode !== "today" ||
    statusFilter !== "all" ||
    jenisFilter !== "all" ||
    driverFilter !== "all" ||
    dropPointFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setDateMode("today");
    setCustomDate(todayStr);
    setStatusFilter("all");
    setJenisFilter("all");
    setDriverFilter("all");
    setDropPointFilter("all");
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Jadwal & Riwayat Ritase"
        description="Daftar RIT / penugasan perjalanan — klik baris untuk lihat detail rute & timeline"
        crumbs={[{ label: "Armada", href: "/armada" }, { label: "Jadwal & Riwayat" }]}
      />

      {/* ── UNIFIED FILTER TOOLBAR (Seragam dengan Foto Manifest, Riwayat Implan, & Export Excel) ── */}
      <Card className="rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
        <CardContent className="p-3 sm:p-3.5 space-y-2.5 sm:space-y-3">
          {/* Baris 1: Periode Segmented (Kiri) & Indikator Periode Aktif (Kanan) */}
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:gap-2">
              <div className="flex items-center justify-between gap-2 md:justify-start">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Periode
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300 md:hidden">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span className="truncate">{activeDateRange.label}</span>
                </span>
              </div>

              <div className="grid w-full grid-cols-3 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800 md:flex md:w-auto">
                <button
                  type="button"
                  onClick={() => setDateMode("today")}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 md:px-3 md:py-1 text-[11px] md:text-xs font-semibold whitespace-nowrap text-center transition-all",
                    dateMode === "today"
                      ? "bg-[#0c1e3a] text-white shadow-xs font-bold dark:bg-slate-100 dark:text-slate-900"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                  )}
                >
                  Hari Ini
                </button>

                <button
                  type="button"
                  onClick={() => setDateMode("all")}
                  className={cn(
                    "rounded-md px-2.5 py-1.5 md:px-3 md:py-1 text-[11px] md:text-xs font-semibold whitespace-nowrap text-center transition-all",
                    dateMode === "all"
                      ? "bg-[#0c1e3a] text-white shadow-xs font-bold dark:bg-slate-100 dark:text-slate-900"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                  )}
                >
                  Semua
                </button>

                <div
                  onClick={() => {
                    const el = customDateInputRef.current;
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
                    "relative flex cursor-pointer items-center justify-center gap-1 rounded-md px-2 py-1.5 md:px-3 md:py-1 text-[11px] md:text-xs font-semibold whitespace-nowrap transition-all",
                    dateMode === "custom"
                      ? "bg-[#0c1e3a] text-white shadow-xs font-bold dark:bg-slate-100 dark:text-slate-900"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700"
                  )}
                >
                  <Calendar
                    className={cn(
                      "h-3 w-3 shrink-0 md:h-3.5 md:w-3.5",
                      dateMode === "custom" ? "text-white/80 dark:text-slate-700" : "text-slate-400"
                    )}
                  />
                  <span className="truncate">
                    {dateMode === "custom" ? customDateLabel : "Tanggal"}
                  </span>
                  <input
                    ref={customDateInputRef}
                    type="date"
                    value={customDate}
                    onChange={(e) => {
                      if (e.target.value) {
                        setCustomDate(e.target.value);
                        setDateMode("custom");
                      }
                    }}
                    className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    title="Pilih tanggal spesifik"
                    aria-label="Pilih tanggal spesifik"
                  />
                </div>
              </div>
            </div>

            {/* Kanan: Tanggal Aktif Indicator (Tablet & Desktop) */}
            <div className="hidden md:flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400 shrink-0">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>
                Periode:{" "}
                <strong className="font-semibold text-slate-900 dark:text-white">
                  {activeDateRange.label}
                </strong>
              </span>
            </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-slate-800/80" />

          {/* Baris 2: Search Input + Dropdown Driver & Drop Point (2 kolom sejajar di mobile) */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Cari kode ritase, driver, plat nomor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/60 pl-8 pr-8 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-[#0c1e3a] focus:outline-none transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 dark:hover:bg-slate-700"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center lg:shrink-0">
              <select
                value={driverFilter}
                onChange={(e) => setDriverFilter(e.target.value)}
                aria-label="Filter driver"
                className={cn(
                  "h-9 w-full lg:w-48 rounded-lg border px-2.5 text-xs font-semibold outline-none transition-colors cursor-pointer",
                  driverFilter !== "all"
                    ? "border-amber-400 bg-amber-50/60 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                )}
              >
                <option value="all">Semua Driver ({uniqueDrivers.length})</option>
                {uniqueDrivers.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                value={dropPointFilter}
                onChange={(e) => setDropPointFilter(e.target.value)}
                aria-label="Filter drop point"
                className={cn(
                  "h-9 w-full lg:w-48 rounded-lg border px-2.5 text-xs font-semibold outline-none transition-colors cursor-pointer",
                  dropPointFilter !== "all"
                    ? "border-amber-400 bg-amber-50/60 text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                    : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                )}
              >
                <option value="all">Drop Point ({uniqueDropPoints.length})</option>
                {uniqueDropPoints.map((dp) => (
                  <option key={dp} value={dp}>
                    {dp}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-slate-800/80" />

          {/* Baris 3: Segmented Status + Segmented Jenis + Counter & Reset */}
          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center">
              {/* Status Segmented (2x2 rapi di mobile, 1 baris di sm+) */}
              <div className="grid w-full grid-cols-2 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800 sm:flex sm:w-auto">
                <span className="hidden px-1.5 text-[11px] font-bold text-slate-400 sm:inline">
                  Status:
                </span>
                {statusOptions.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => setStatusFilter(s.value)}
                    className={cn(
                      "inline-flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all",
                      statusFilter === s.value
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    <span>{s.label}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums",
                        statusFilter === s.value
                          ? "bg-slate-200/80 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                          : "bg-slate-200/60 text-slate-500 dark:bg-slate-700/60 dark:text-slate-400"
                      )}
                    >
                      {s.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Jenis Segmented (3 kolom penuh di mobile, ringkas di sm+) */}
              <div className="grid w-full grid-cols-3 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800 sm:flex sm:w-auto">
                <span className="hidden px-1.5 text-[11px] font-bold text-slate-400 sm:inline">
                  Jenis:
                </span>
                {[
                  { value: "all", label: "Semua" },
                  { value: "outgoing", label: "Outgoing" },
                  { value: "incoming", label: "Incoming" },
                ].map((j) => (
                  <button
                    key={j.value}
                    type="button"
                    onClick={() => setJenisFilter(j.value)}
                    className={cn(
                      "rounded-md px-2.5 py-1.5 sm:py-1 text-[11px] sm:text-xs font-semibold whitespace-nowrap text-center transition-all",
                      jenisFilter === j.value
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-bold"
                        : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                    )}
                  >
                    {j.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Result Counter & Reset Button */}
            <div className="flex items-center justify-between gap-2.5 pt-0.5 xl:justify-end xl:pt-0 shrink-0">
              <span className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                Menampilkan{" "}
                <strong className="font-semibold tabular-nums text-slate-900 dark:text-white">
                  {rows.length}
                </strong>{" "}
                ritase
              </span>
              {hasFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400 transition-colors"
                  title="Reset semua filter"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── DATA TABLE ── */}
      <DataTable<Ritase>
        loading={isLoading}
        rows={rows}
        rowKey={(r) => String(r.id_ritase)}
        showRowIndex
        rowIndexHeader="No."
        emptyText="Belum ada jadwal"
        onRowClick={(r) => router.push(`/armada/trips/${r.id_ritase}`)}
        rowClassName={(r) => {
          const s = r.status === "direncanakan" && isRitaseExpired(r.jam_selesai, r.tanggal, r.jam_mulai) ? "tidak terlaksana" : r.status;
          if (s === "berjalan") return "border-l-4 border-l-sky-500 hover:bg-sky-50/30";
          if (s === "selesai") return "border-l-4 border-l-emerald-500 hover:bg-emerald-50/20";
          if (s === "tidak terlaksana") return "border-l-4 border-l-rose-500 hover:bg-rose-50/20";
          return "border-l-4 border-l-amber-400 hover:bg-amber-50/20";
        }}
        columns={[
          {
            header: "Kode",
            className: "whitespace-nowrap font-mono text-xs font-semibold",
            sortKey: "kode_ritase",
            sortable: true,
            render: (r) => (
              <Link href={`/armada/trips/${r.id_ritase}`} className="text-slate-900 hover:text-[#FEA103] dark:text-slate-100">
                {r.kode_ritase}
              </Link>
            ),
          },
          {
            header: "Tanggal",
            className: "tabular-nums text-xs text-slate-700 dark:text-slate-300",
            sortKey: "tanggal",
            sortable: true,
            render: (r) => formatDateDMY(r.tanggal),
          },
          {
            header: "Driver",
            className: "text-xs font-medium uppercase",
            sortKey: "nama_driver",
            sortable: true,
            render: (r) => (
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                {r.nama_driver}
                <WhatsAppContact phone={contactDrivers?.find((d) => d.id_driver === r.id_driver)?.no_hp} name={r.nama_driver} compact />
              </span>
            ),
          },
          {
            header: "Plat",
            className: "font-mono text-xs text-slate-700 dark:text-slate-300",
            sortKey: "plat_nomor",
            sortable: true,
            render: (r) => r.plat_nomor,
          },
          {
            header: "RIT",
            className: "text-center tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200",
            sortKey: "ritase_ke",
            sortable: true,
            render: (r) => r.ritase_ke ?? "-",
          },
          {
            header: "Tujuan / Drop Point",
            className: "text-xs text-slate-700 dark:text-slate-300",
            render: (r) => (
              <span className="line-clamp-1" title={r.nama_drop_point ?? ""}>
                {r.nama_drop_point || "-"}
              </span>
            ),
          },
          {
            header: "Mulai",
            className: "tabular-nums text-xs text-slate-600 dark:text-slate-400",
            sortKey: "jam_berangkat",
            sortable: true,
            render: (r) => r.jam_berangkat?.slice(0, 5) || "-",
          },
          {
            header: "Selesai",
            className: "tabular-nums text-xs text-slate-600 dark:text-slate-400",
            sortKey: "jam_tiba",
            sortable: true,
            render: (r) => r.jam_tiba?.slice(0, 5) || "-",
          },
          {
            header: "Status",
            sortKey: "status",
            sortable: true,
            render: (r) => {
              const expired = r.status === "direncanakan" && isRitaseExpired(r.jam_selesai, r.tanggal, r.jam_mulai);
              return <StatusBadge status={expired ? "tidak terlaksana" : r.status} />;
            },
          },
        ]}
      />
    </div>
  );
}

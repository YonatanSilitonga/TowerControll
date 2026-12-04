"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { Clock, AlertTriangle, AlertCircle, CheckCircle2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAdminMasterOptions } from "@/hooks/use-admin-ritase";

export interface RitDefinition {
  id: number;
  name: string;
  timeRange: string;
  startHour: number;
  startMinute: number;
  endHour: number;
  endMinute: number;
  crossesMidnight?: boolean;
}

export const RIT_SCHEDULES: RitDefinition[] = [
  {
    id: 1,
    name: "Rit 1",
    timeRange: "00:00–19:59",
    startHour: 0,
    startMinute: 0,
    endHour: 19,
    endMinute: 59,
  },
  {
    id: 2,
    name: "Rit 2",
    timeRange: "16:00–23:59",
    startHour: 16,
    startMinute: 0,
    endHour: 23,
    endMinute: 59,
  },
  {
    id: 3,
    name: "Rit 3",
    timeRange: "20:00–03:00",
    startHour: 20,
    startMinute: 0,
    endHour: 3,
    endMinute: 0,
    crossesMidnight: true,
  },
];

function parseTime(value: string): [number, number] {
  const [h, m] = value.split(":");
  return [Number(h) || 0, Number(m) || 0];
}

function schedulesFromConfig(
  config?: Array<{ jenis: string; ritase_ke: number; jam_mulai: string; jam_selesai: string }>
): RitDefinition[] {
  if (!config || config.length === 0) return RIT_SCHEDULES;
  return RIT_SCHEDULES.map((fallback) => {
    const found = config.find(
      (j) => j.jenis === "outgoing" && j.ritase_ke === fallback.id
    );
    if (!found) return fallback;
    const [startHour, startMinute] = parseTime(found.jam_mulai);
    const [endHour, endMinute] = parseTime(found.jam_selesai);
    const fmt = (h: number, m: number) =>
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    return {
      ...fallback,
      timeRange: `${fmt(startHour, startMinute)}–${fmt(endHour, endMinute)}`,
      startHour,
      startMinute,
      endHour,
      endMinute,
      crossesMidnight: endHour * 60 + endMinute <= startHour * 60 + startMinute,
    };
  });
}

export type AlertLevel = "normal" | "warning" | "critical" | "expired";

export interface ActiveRitStatus {
  definition: RitDefinition;
  targetEndTime: Date;
  remainingMs: number;
  formattedRemaining: string;
  alertLevel: AlertLevel;
  alertMessage: string | null;
}

export function calculateRitStatus(
  rit: RitDefinition,
  now: Date
): {
  isActive: boolean;
  targetEndTime: Date;
  remainingMs: number;
  alertLevel: AlertLevel;
  alertMessage: string | null;
} {
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const currMinuteOfDay = h * 60 + m + s / 60;

  const startMin = rit.startHour * 60 + rit.startMinute;
  const endMin = rit.endHour * 60 + rit.endMinute;

  let isActive = false;
  let targetEndTime = new Date(now);

  if (!rit.crossesMidnight) {
    if (currMinuteOfDay >= startMin && currMinuteOfDay <= endMin + 59 / 60) {
      isActive = true;
      targetEndTime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        rit.endHour,
        rit.endMinute,
        59,
        999
      );
    }
  } else {
    if (currMinuteOfDay >= startMin) {
      isActive = true;
      targetEndTime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
        rit.endHour,
        rit.endMinute,
        59,
        999
      );
    } else if (currMinuteOfDay <= endMin + 59 / 60) {
      isActive = true;
      targetEndTime = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        rit.endHour,
        rit.endMinute,
        59,
        999
      );
    }
  }

  const remainingMs = targetEndTime.getTime() - now.getTime();

  let alertLevel: AlertLevel = "normal";
  let alertMessage: string | null = null;

  if (isActive) {
    if (remainingMs <= 0) {
      alertLevel = "expired";
      alertMessage = "Waktu ritase telah berakhir!";
    } else {
      const minutesLeft = remainingMs / (1000 * 60);
      if (minutesLeft <= 60) {
        alertLevel = "critical";
        alertMessage = "Selesaikan waktu pengiriman secepatnya!";
      } else if (minutesLeft <= 90) {
        alertLevel = "warning";
        alertMessage = "Waktu ritase akan habis, segera percepat pengerjaan!";
      }
    }
  }

  return { isActive, targetEndTime, remainingMs, alertLevel, alertMessage };
}

export function formatDuration(ms: number): string {
  if (ms <= 0) return "00j 00m";
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  return `${String(hours).padStart(2, "0")}j ${String(mins).padStart(2, "0")}m`;
}

/** Chip ritase dengan visual executive badge */
function RitChip({ rit, compactLabel = false }: { rit: ActiveRitStatus; compactLabel?: boolean }) {
  const isCritical = rit.alertLevel === "critical";
  const isWarning = rit.alertLevel === "warning";

  return (
    <div
      className={cn(
        "flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-lg border transition-all select-none shrink-0",
        isCritical
          ? "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
          : isWarning
          ? "bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300"
          : "bg-slate-100/80 dark:bg-slate-800/80 border-slate-200/80 dark:border-slate-700/80 text-slate-700 dark:text-slate-200"
      )}
    >
      {/* Indicator Pulse Dot */}
      <span className="relative flex h-2 w-2 items-center justify-center">
        {isCritical ? (
          <>
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-rose-500" />
          </>
        ) : isWarning ? (
          <>
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
          </>
        ) : (
          <>
            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
          </>
        )}
      </span>

      {/* Nama Rit */}
      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-900 dark:text-slate-100">
        {compactLabel ? `R${rit.definition.id}` : rit.definition.name}
      </span>

      {/* Countdown Timer */}
      <span
        className={cn(
          "font-mono text-[10px] sm:text-[11px] font-bold tabular-nums",
          isCritical
            ? "text-rose-600 dark:text-rose-400"
            : isWarning
            ? "text-amber-700 dark:text-amber-400"
            : "text-emerald-700 dark:text-emerald-400"
        )}
      >
        {rit.formattedRemaining}
      </span>

      {/* Alert Pill Tag */}
      {isCritical && (
        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-rose-600 text-[9px] font-black text-white uppercase tracking-wider animate-pulse">
          <AlertCircle className="h-2.5 w-2.5" />
          <span className="hidden sm:inline">Percepat!</span>
        </span>
      )}
      {isWarning && (
        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-amber-500 text-[9px] font-black text-white uppercase tracking-wider">
          <AlertTriangle className="h-2.5 w-2.5" />
          <span className="hidden sm:inline">Segera</span>
        </span>
      )}
    </div>
  );
}

export function HeaderRitaseTimer() {
  const [now, setNow] = useState<Date>(() => new Date());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { data: masterOptions } = useAdminMasterOptions();

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [mobileMenuOpen]);

  const schedules = useMemo(
    () => schedulesFromConfig(masterOptions?.jam_ritase),
    [masterOptions?.jam_ritase]
  );

  const activeRits = useMemo<ActiveRitStatus[]>(() => {
    return schedules.flatMap((rit) => {
      const res = calculateRitStatus(rit, now);
      if (!res.isActive) return [];
      return [
        {
          definition: rit,
          targetEndTime: res.targetEndTime,
          remainingMs: res.remainingMs,
          formattedRemaining: formatDuration(res.remainingMs),
          alertLevel: res.alertLevel,
          alertMessage: res.alertMessage,
        } satisfies ActiveRitStatus,
      ];
    });
  }, [now, schedules]);

  // Rit paling mendesak untuk ditampilkan di layar sempit (< sm)
  const primaryRit = useMemo<ActiveRitStatus | null>(() => {
    if (activeRits.length === 0) return null;
    const priority: Record<AlertLevel, number> = {
      critical: 0,
      warning: 1,
      normal: 2,
      expired: 3,
    };
    return [...activeRits].sort(
      (a, b) => priority[a.alertLevel] - priority[b.alertLevel] || a.remainingMs - b.remainingMs
    )[0];
  }, [activeRits]);

  // Jam HH:MM
  const hoursStr = useMemo(() => String(now.getHours()).padStart(2, "0"), [now]);
  const minutesStr = useMemo(() => String(now.getMinutes()).padStart(2, "0"), [now]);

  // Tanggal
  const dateShort = useMemo(
    () => now.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
    [now]
  );
  const dateLong = useMemo(
    () =>
      now.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [now]
  );

  const hasCritical = activeRits.some((r) => r.alertLevel === "critical");
  const hasWarning = activeRits.some((r) => r.alertLevel === "warning");

  return (
    <div ref={containerRef} className="relative min-w-0 max-w-full">
      <div
        className={cn(
          "inline-flex items-center gap-1.5 sm:gap-2 rounded-xl border px-2 sm:px-2.5 py-1 transition-all duration-300 shadow-xs",
          "max-w-full whitespace-nowrap text-xs shrink min-w-0 backdrop-blur-md",
          hasCritical
            ? "border-rose-300 dark:border-rose-900 bg-rose-50/80 dark:bg-rose-950/40 ring-1 ring-rose-500/20"
            : hasWarning
            ? "border-amber-300 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/40 ring-1 ring-amber-500/20"
            : "border-slate-200/90 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90"
        )}
      >
        {/* ── SEKSI 1: JAM & TANGGAL (PROFESSIONAL EXECUTIVE STYLE) ── */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden sm:flex items-center justify-center w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60">
            <Clock className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
          </div>

          <div className="flex items-baseline gap-1.5">
            {/* Jam Digital */}
            <span className="font-mono text-[12px] sm:text-[13px] font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
              {hoursStr}
              <span className="animate-pulse text-slate-400 dark:text-slate-500">:</span>
              {minutesStr}
            </span>

            {/* Tanggal */}
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden sm:inline md:hidden">
              {dateShort}
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 hidden md:inline">
              {dateLong}
            </span>
          </div>
        </div>

        {/* ── SEPARATOR DIVIDER ── */}
        <div className="h-3.5 sm:h-4 w-px bg-slate-200 dark:bg-slate-700 shrink-0" />

        {/* ── SEKSI 2: STATUS RITASE ── */}
        {activeRits.length === 0 ? (
          <div className="flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-700/60 text-[10px] sm:text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
            <CheckCircle2 className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-emerald-500" />
            <span>Jeda</span>
            <span className="hidden sm:inline">Ritase</span>
          </div>
        ) : (
          <>
            {/* Mobile (< sm): tampilkan 1 rit paling mendesak + tombol expand jika > 1 rit */}
            <div className="flex sm:hidden items-center gap-1 shrink-0">
              {primaryRit && (
                <button
                  type="button"
                  onClick={() => activeRits.length > 1 && setMobileMenuOpen((v) => !v)}
                  aria-expanded={activeRits.length > 1 ? mobileMenuOpen : undefined}
                  aria-label="Lihat semua ritase aktif"
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg",
                    activeRits.length > 1 && "cursor-pointer active:scale-95 transition-transform"
                  )}
                >
                  <RitChip rit={primaryRit} compactLabel />
                  {activeRits.length > 1 && (
                    <span className="inline-flex items-center gap-0.5 rounded-md bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">
                      +{activeRits.length - 1}
                      <ChevronDown className={cn("h-2.5 w-2.5 transition-transform", mobileMenuOpen && "rotate-180")} />
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Tablet & Desktop (>= sm): tampilkan semua rit aktif */}
            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
              {activeRits.map((rit) => (
                <RitChip key={rit.definition.id} rit={rit} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Popover detail semua ritase aktif khusus mobile */}
      {mobileMenuOpen && activeRits.length > 1 && (
        <div className="sm:hidden absolute left-0 top-full mt-1.5 z-50 w-60 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-1.5 flex items-center justify-between border-b border-slate-100 pb-1.5 dark:border-slate-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Ritase Aktif ({activeRits.length})
            </span>
            <span className="text-[10px] text-slate-400">{dateShort}</span>
          </div>
          <div className="space-y-1.5">
            {activeRits.map((rit) => (
              <div
                key={rit.definition.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-slate-50/80 px-2 py-1.5 dark:bg-slate-800/60"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                    {rit.definition.name}
                  </p>
                  <p className="font-mono text-[9px] text-slate-400">
                    {rit.definition.timeRange} WIB
                  </p>
                </div>
                <RitChip rit={rit} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


"use client";

import { useRef } from "react";
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { addDays, formatDayLabel, todayWIB } from "@/lib/day-category";
import { cn } from "@/lib/utils";

/** Format ringkas "2026-12-02" → "2 Des 2026" (cocok untuk input rentang Dari/Sampai). */
function formatCompactDate(dateStr: string): string {
  const parts = dateStr.slice(0, 10).split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr || "Pilih tanggal";
  const [y, m, d] = parts;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * Tombol input tanggal tunggal bergaya modern (tanpa kotak date bawaan browser yang
 * ikonnya suka melayang di tengah). Cocok untuk rentang Dari / Sampai.
 */
export function DatePickerField({
  value,
  onChange,
  min,
  max,
  ariaLabel = "Pilih tanggal",
  className,
}: {
  value: string;
  onChange: (nextDate: string) => void;
  min?: string;
  max?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    const el = inputRef.current;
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
  };

  return (
    <div
      onClick={openPicker}
      className={cn(
        "relative flex h-9 w-full cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 sm:w-[154px]",
        className
      )}
    >
      <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0c1e3a]/70 dark:text-slate-400" />
      <span className="min-w-0 flex-1 truncate whitespace-nowrap tabular-nums">
        {formatCompactDate(value)}
      </span>
      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <input
        ref={inputRef}
        type="date"
        value={value}
        min={min}
        max={max}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

interface DateFilterActionsProps {
  value: string;
  onChange: (nextDate: string) => void;
  max?: string;
  onRefresh?: () => void;
  isFetching?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Kontrol tanggal modern untuk halaman laporan & dasbor:
 * - Tombol ‹ / › untuk geser hari cepat dalam 1 tap
 * - Label tanggal terformat ("Rab, 2 Des 2026") dengan native date picker overlay penuh
 * - Opsional tombol "Muat ulang" sejajar rapi di kanan
 */
export function DateFilterActions({
  value,
  onChange,
  max,
  onRefresh,
  isFetching = false,
  ariaLabel = "Pilih tanggal",
  className,
}: DateFilterActionsProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const canGoNext = !max || value < max;

  const openPicker = () => {
    const el = inputRef.current;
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
  };

  return (
    <div className={cn("flex w-full items-center gap-2 sm:w-auto", className)}>
      {/* Segmented Date Stepper & Picker */}
      <div className="flex h-9 min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs dark:border-slate-700 dark:bg-slate-900 sm:flex-none">
        <button
          type="button"
          onClick={() => onChange(addDays(value, -1))}
          title="Hari sebelumnya"
          aria-label="Hari sebelumnya"
          className="flex h-full shrink-0 items-center justify-center border-r border-slate-100 px-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <div
          onClick={openPicker}
          className="relative flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 px-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-800 sm:min-w-[152px]"
        >
          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#0c1e3a]/70 dark:text-slate-400" />
          <span className="truncate whitespace-nowrap tabular-nums">
            {formatDayLabel(value)}
          </span>
          <input
            ref={inputRef}
            type="date"
            value={value}
            max={max}
            onChange={(e) => onChange(e.target.value || max || todayWIB())}
            aria-label={ariaLabel}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>

        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => {
            const next = addDays(value, 1);
            onChange(max && next > max ? max : next);
          }}
          title="Hari berikutnya"
          aria-label="Hari berikutnya"
          className="flex h-full shrink-0 items-center justify-center border-l border-slate-100 px-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-35 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Tombol Muat Ulang */}
      {onRefresh && (
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-2xs transition-all hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={cn("h-3.5 w-3.5 shrink-0", isFetching && "animate-spin")} />
          <span className="whitespace-nowrap">Muat ulang</span>
        </button>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRitaseGatewayAlerts } from "@/hooks/use-ritase-gateway-alerts";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  Clock,
  MapPin,
  MessageCircle,
  X,
  Volume2,
  VolumeX,
  ChevronDown,
  ChevronUp,
  ShieldAlert,
} from "lucide-react";

function playBeep(isOverdue: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = isOverdue ? "sawtooth" : "sine";
    osc.frequency.setValueAtTime(isOverdue ? 880 : 620, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Abaikan jika browser memblokir autoplay audio
  }
}

export function RitaseGatewayAlertBanner({ compact = false }: { compact?: boolean }) {
  const [dismissedIds, setDismissedIds] = useState<Set<number>>(new Set());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const lastAlertedCountRef = useRef(0);

  const { items: alertItems, hasCritical } = useRitaseGatewayAlerts({
    dismissedIds,
    includeFinished: false,
    excludeArrived: true,
  });

  // Bunyikan beep audio halus saat ada peringatan baru yang masuk
  useEffect(() => {
    if (alertItems.length > 0 && alertItems.length > lastAlertedCountRef.current && soundEnabled) {
      const hasOverdue = alertItems.some((i) => i.isOverdue);
      playBeep(hasOverdue);
    }
    lastAlertedCountRef.current = alertItems.length;
  }, [alertItems, soundEnabled]);

  if (alertItems.length === 0) return null;

  const firstItem = alertItems[0];
  const firstStatusShort = firstItem
    ? firstItem.isOverdue
      ? `-${Math.abs(firstItem.diffMinutes)}m`
      : `${firstItem.diffMinutes}m`
    : "";

  const dismissAll = () => {
    const allIds = new Set(dismissedIds);
    alertItems.forEach((i) => allIds.add(i.idRitase));
    setDismissedIds(allIds);
  };

  return (
    <aside
      aria-label="Peringatan Keterlambatan Gateway"
      className={cn(
        "transition-all duration-300",
        compact ? "w-full" : "w-full px-3 pt-2.5 pb-0.5 sm:px-4 sm:pt-3 sm:pb-1"
      )}
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-xl border shadow-md sm:shadow-lg transition-all",
          hasCritical
            ? "border-rose-300 bg-rose-50/95 text-rose-950 dark:border-rose-900/60 dark:bg-rose-950/85 dark:text-rose-100"
            : "border-amber-300 bg-amber-50/95 text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/85 dark:text-amber-100"
        )}
      >
        {/* Compact 1-bar summary: tampil di mobile (< sm), dan selalu di mode compact (Live Maps) saat belum di-expand */}
        <div
          className={cn(
            "flex items-center justify-between gap-2 px-2.5 py-2",
            compact ? "flex" : "flex sm:hidden"
          )}
        >
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span
              className={cn(
                "flex h-6 w-6 shrink-0 items-center justify-center rounded-md shadow-xs",
                hasCritical ? "bg-rose-600 text-white animate-pulse" : "bg-amber-600 text-white"
              )}
            >
              {hasCritical ? <ShieldAlert className="h-3.5 w-3.5" /> : <AlertTriangle className="h-3.5 w-3.5" />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[11px] font-extrabold tracking-tight">
                  {alertItems.length} Driver {hasCritical ? "Terlambat" : "Hampir Terlambat"}
                </span>
                {firstItem && (
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold tabular-nums",
                      hasCritical
                        ? "bg-rose-600 text-white"
                        : "bg-amber-600 text-white"
                    )}
                  >
                    {firstStatusShort}
                  </span>
                )}
              </div>
              {firstItem && (
                <p className="truncate text-[10px] opacity-80">
                  {firstItem.namaDriver} ({firstItem.nopol}) · {firstItem.namaGateway}
                  {alertItems.length > 1 ? ` +${alertItems.length - 1} lainnya` : ""}
                </p>
              )}
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-bold",
                hasCritical
                  ? "bg-rose-200/80 text-rose-900 dark:bg-rose-900/70 dark:text-rose-100"
                  : "bg-amber-200/80 text-amber-900 dark:bg-amber-900/70 dark:text-amber-100"
              )}
            >
              {expanded ? "Tutup" : "Detail"}
              {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </span>
          </button>

          <button
            type="button"
            onClick={dismissAll}
            title="Tutup semua peringatan"
            aria-label="Tutup semua peringatan"
            className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-black/5 hover:text-slate-700 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Desktop full header (muncul di >= sm saat bukan compact) */}
        {!compact && (
          <div className="hidden sm:flex items-center justify-between border-b border-black/5 px-4 py-2.5 dark:border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={cn(
                  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg shadow-sm",
                  hasCritical ? "bg-rose-600 text-white animate-pulse" : "bg-amber-600 text-white"
                )}
              >
                {hasCritical ? <ShieldAlert className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">
                    {hasCritical ? "Peringatan Kritis: Terlambat Sampai Gateway" : "Peringatan SLA: Waktu Menuju Gateway Mau Habis"}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold",
                      hasCritical ? "bg-rose-200 text-rose-800 dark:bg-rose-900 dark:text-rose-200" : "bg-amber-200 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                    )}
                  >
                    {alertItems.length} Driver
                  </span>
                </div>
                <p className="text-[11px] opacity-80">
                  Driver reguler belum update status sampai ke gateway dan batas waktu segera berakhir. Segera hubungi driver!
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                title={soundEnabled ? "Matikan suara notifikasi" : "Nyalakan suara notifikasi"}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-black/5 hover:text-slate-700 dark:hover:bg-white/10"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-50" />}
              </button>
              <button
                type="button"
                onClick={dismissAll}
                title="Tutup semua peringatan"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-black/5 hover:text-slate-700 dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* List card driver yang bermasalah */}
        <div
          className={cn(
            "space-y-1.5 border-t border-black/5 p-2 dark:border-white/10 sm:border-t-0",
            compact
              ? expanded
                ? "block max-h-[55dvh] overflow-y-auto"
                : "hidden"
              : expanded
                ? "block"
                : "hidden sm:block"
          )}
        >
          {alertItems.map((item) => (
            <div
              key={item.idRitase}
              className={cn(
                "flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3 rounded-lg bg-white/90 p-2.5 sm:p-3 shadow-xs dark:bg-slate-900/85 transition-all",
                item.isOverdue
                  ? "border border-rose-200 hover:border-rose-300 dark:border-rose-900"
                  : "border border-amber-200 hover:border-amber-300 dark:border-amber-900"
              )}
            >
              {/* Info driver & ritase */}
              <div className="flex items-start justify-between gap-2 min-w-0 flex-1">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white uppercase tracking-tight">
                      {item.namaDriver}
                    </span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] sm:text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                      {item.nopol}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      Rit {item.ritaseKe}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400 shrink-0" />
                      Tujuan: <strong className="text-slate-800 dark:text-slate-200">{item.namaGateway}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-slate-400 shrink-0" />
                      Batas: <strong>{item.jamSelesai} WIB</strong>
                    </span>
                  </div>
                </div>

                {/* Tombol tutup per item khusus mobile */}
                <button
                  type="button"
                  onClick={() => {
                    setDismissedIds((prev) => new Set(prev).add(item.idRitase));
                  }}
                  title="Abaikan untuk sesi ini"
                  aria-label="Abaikan peringatan ini"
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 sm:hidden"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Countdown / Status keterlambatan & Tombol Aksi */}
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
                <div className="flex items-center justify-between sm:block sm:text-right">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 sm:py-1 text-[11px] sm:text-xs font-extrabold shadow-2xs",
                      item.isOverdue
                        ? "bg-rose-600 text-white animate-pulse"
                        : "bg-amber-500 text-white"
                    )}
                  >
                    <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                    {item.isOverdue
                      ? `Terlambat ${Math.abs(item.diffMinutes)} Menit!`
                      : `Sisa ${item.diffMinutes} Menit Lagi`}
                  </span>
                  <p className="text-[10px] font-medium text-slate-500 sm:mt-0.5">
                    {item.isOverdue ? "Segera hubungi driver" : "Menuju batas waktu"}
                  </p>
                </div>

                {/* Tombol Aksi: 2 kolom rapi di mobile, inline di desktop */}
                <div className="grid w-full grid-cols-2 gap-1.5 sm:flex sm:w-auto sm:items-center sm:gap-2">
                  {item.waUrl ? (
                    <a
                      href={item.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(
                        "inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 py-2 text-[11px] sm:px-3 sm:text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition-all",
                        !(item.idKendaraan > 0) && "col-span-2"
                      )}
                    >
                      <MessageCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                      <span className="truncate">Hubungi Driver</span>
                    </a>
                  ) : (
                    <span className="inline-flex items-center justify-center rounded-lg border border-dashed border-slate-200 px-2 py-1.5 text-[10px] text-slate-400 italic">
                      No HP kosong
                    </span>
                  )}

                  {item.idKendaraan > 0 && (
                    <Link
                      href={`/armada/live-map?kendaraan=${item.idKendaraan}`}
                      onClick={() => compact && setExpanded(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-[11px] sm:px-3 sm:text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95 transition-all dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-600 shrink-0" />
                      <span className="truncate">Pantau Peta</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setDismissedIds((prev) => new Set(prev).add(item.idRitase));
                    }}
                    title="Abaikan untuk sesi ini"
                    className="hidden sm:inline-flex rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}


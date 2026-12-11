"use client";

import { useEffect, useMemo, useState } from "react";
import { useAdminRitase } from "@/hooks/use-admin-ritase";
import { useDriver } from "@/hooks/use-armada";
import { todayWIB } from "@/lib/day-category";
import { whatsappUrl } from "@/lib/whatsapp";
import type { AdminRitaseItem, DriverArmada } from "@/types/armada";

const ALERT_WINDOW_MINUTES = 20;
const LIVE_OVERDUE_LIMIT_MINUTES = 240;
const ALERT_REFETCH_INTERVAL_MS = 10_000;
const CANCELLED_STATUSES = new Set(["batal", "dibatalkan", "cancelled", "canceled"]);

export type GatewayAlertKind = "warning" | "overdue";

export interface GatewayAlertItem {
  idRitase: number;
  kodeRitase: string;
  ritaseKe: number;
  namaDriver: string;
  nopol: string;
  idKendaraan: number;
  namaGateway: string;
  jamSelesai: string;
  jamTiba: string | null;
  /** Waktu driver menekan status Tiba di gateway/stop terakhir. */
  jamTibaGateway: string | null;
  diffMinutes: number;
  isOverdue: boolean;
  kind: GatewayAlertKind;
  status: string;
  phone: string;
  waUrl: string | null;
  totalAwb: number;
  totalAwbRencana: number;
  totalKoli: number;
  totalEceran: number;
  totalHighValue: number;
  gatewayAkhir: string;
  gatewayAkhirNama: string;
  hasKonfirmasi: boolean;
  koliGatewayAkhir: number;
  ecerGatewayAkhir: number;
  hvGatewayAkhir: number;
}

function parseTimeToMinutes(value?: string | null): number | null {
  if (!value) return null;
  const parts = value.split(":");
  if (parts.length < 2) return null;
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

function getWibMinutesNow(): number {
  const now = new Date();
  const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return wib.getUTCHours() * 60 + wib.getUTCMinutes();
}

function calculateLiveDiffMinutes(
  jamSelesai: string,
  jamMulai?: string | null,
  nowMinutes = getWibMinutesNow()
): number {
  const deadline = parseTimeToMinutes(jamSelesai);
  if (deadline === null) return 999;

  const start = parseTimeToMinutes(jamMulai);
  let deadlineMinutes = deadline;

  if (start !== null && start > deadlineMinutes && nowMinutes >= start) {
    deadlineMinutes += 24 * 60;
  }

  return deadlineMinutes - nowMinutes;
}

function calculateFinishedDiffMinutes(
  jamSelesai: string,
  jamTiba: string,
  jamMulai?: string | null
): number {
  const deadline = parseTimeToMinutes(jamSelesai);
  const actual = parseTimeToMinutes(jamTiba);
  if (deadline === null || actual === null) return 0;

  const start = parseTimeToMinutes(jamMulai);
  let deadlineMinutes = deadline;
  let actualMinutes = actual;

  if (start !== null && start > deadlineMinutes) {
    deadlineMinutes += 24 * 60;
    const sameDayActual = actualMinutes;
    const nextDayActual = actualMinutes + 24 * 60;
    actualMinutes =
      Math.abs(nextDayActual - deadlineMinutes) < Math.abs(sameDayActual - deadlineMinutes)
        ? nextDayActual
        : sameDayActual;
  } else if (start === null && deadlineMinutes - actualMinutes > 12 * 60) {
    actualMinutes += 24 * 60;
  }

  return deadlineMinutes - actualMinutes;
}

function getGatewayName(ritase: AdminRitaseItem): string {
  const gatewayStop =
    ritase.stops && ritase.stops.length > 0 ? ritase.stops[ritase.stops.length - 1] : null;
  return gatewayStop?.nama_lokasi || ritase.nama_drop_point || "Gateway";
}

export function buildGatewayAlertItems({
  ritases,
  drivers,
  selectedDate,
  today,
  dismissedIds,
  includeFinished = true,
  excludeArrived = false,
  nowMinutes,
}: {
  ritases?: AdminRitaseItem[];
  drivers?: DriverArmada[];
  selectedDate: string;
  today: string;
  dismissedIds?: Set<number>;
  includeFinished?: boolean;
  /** Sembunyikan driver yang sudah menekan status Tiba di gateway. */
  excludeArrived?: boolean;
  nowMinutes?: number;
}): GatewayAlertItem[] {
  if (!ritases || !Array.isArray(ritases)) return [];
  if (selectedDate > today) return [];

  const isToday = selectedDate === today;
  const phoneMap = new Map<number, string>();
  if (drivers && Array.isArray(drivers)) {
    for (const driver of drivers) {
      if (driver.id_driver && driver.no_hp) {
        phoneMap.set(driver.id_driver, driver.no_hp);
      }
    }
  }

  const items: GatewayAlertItem[] = [];

  for (const ritase of ritases) {
    if (dismissedIds?.has(ritase.id_ritase)) continue;

    const status = (ritase.status || "").toLowerCase();
    if (CANCELLED_STATUSES.has(status)) continue;
    if (!includeFinished && status === "selesai") continue;

    const jamSelesai = ritase.jam_selesai?.slice(0, 5);
    if (!jamSelesai) continue;

    const jamTiba = ritase.jam_tiba?.slice(0, 5) || null;
    const jamTibaGateway = ritase.jam_tiba_gateway?.slice(0, 5) || null;

    // Banner live: hilang begitu driver menekan Tiba di gateway.
    if (excludeArrived && jamTibaGateway) continue;

    // Acuan keterlambatan = waktu Tiba gateway; fallback ke waktu Selesai
    // hanya untuk data lama yang tidak punya event Tiba gateway.
    const arrivalTime = jamTibaGateway ?? jamTiba;

    let kind: GatewayAlertKind | null = null;
    let diffMinutes = 0;

    if (isToday) {
      if (arrivalTime) {
        diffMinutes = calculateFinishedDiffMinutes(jamSelesai, arrivalTime, ritase.jam_mulai);
        // Sudah tiba: yang tepat waktu tidak perlu diwarnai, hanya yang telat.
        if (diffMinutes < 0) {
          kind = "overdue";
        }
      } else {
        diffMinutes = calculateLiveDiffMinutes(jamSelesai, ritase.jam_mulai, nowMinutes);
        if (diffMinutes <= ALERT_WINDOW_MINUTES && diffMinutes >= -LIVE_OVERDUE_LIMIT_MINUTES) {
          kind = diffMinutes < 0 ? "overdue" : "warning";
        }
      }
    } else if (arrivalTime) {
      diffMinutes = calculateFinishedDiffMinutes(jamSelesai, arrivalTime, ritase.jam_mulai);
      if (diffMinutes < 0) {
        kind = "overdue";
      }
    }

    if (!kind) continue;

    const phone = phoneMap.get(ritase.id_driver) || "";
    const waUrl = whatsappUrl(phone);

    items.push({
      idRitase: ritase.id_ritase,
      kodeRitase: ritase.kode_ritase || `RIT-${ritase.id_ritase}`,
      ritaseKe: ritase.ritase_ke || 1,
      namaDriver: ritase.nama_driver || "Driver",
      nopol: ritase.nopol || "-",
      idKendaraan: ritase.id_kendaraan,
      namaGateway: getGatewayName(ritase),
      jamSelesai,
      jamTiba,
      jamTibaGateway,
      diffMinutes,
      isOverdue: kind === "overdue",
      kind,
      status: ritase.status || "",
      phone,
      waUrl,
      totalAwb: ritase.total_awb ?? 0,
      totalAwbRencana: ritase.total_awb_rencana ?? 0,
      totalKoli: ritase.total_koli ?? 0,
      totalEceran: ritase.total_eceran ?? 0,
      totalHighValue: ritase.total_high_value ?? 0,
      gatewayAkhir: ritase.gateway_akhir ?? "",
      gatewayAkhirNama: ritase.gateway_akhir_nama ?? "",
      hasKonfirmasi: ritase.has_konfirmasi ?? false,
      koliGatewayAkhir: ritase.koli_gateway_akhir ?? 0,
      ecerGatewayAkhir: ritase.ecer_gateway_akhir ?? 0,
      hvGatewayAkhir: ritase.hv_gateway_akhir ?? 0,
    });
  }

  const kindRank: Record<GatewayAlertKind, number> = {
    overdue: 0,
    warning: 1,
  };

  items.sort((a, b) => {
    const rankDiff = kindRank[a.kind] - kindRank[b.kind];
    if (rankDiff !== 0) return rankDiff;
    return a.diffMinutes - b.diffMinutes;
  });

  return items;
}

export function useRitaseGatewayAlerts({
  tanggal,
  dismissedIds,
  includeFinished = true,
  excludeArrived = false,
}: {
  tanggal?: string;
  dismissedIds?: Set<number>;
  includeFinished?: boolean;
  /** Sembunyikan driver yang sudah menekan status Tiba di gateway. */
  excludeArrived?: boolean;
} = {}) {
  const today = useMemo(() => todayWIB(), []);
  const selectedDate = tanggal || today;
  const isToday = selectedDate === today;

  const {
    data: ritases,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAdminRitase(selectedDate, { refetchInterval: ALERT_REFETCH_INTERVAL_MS });
  const { data: drivers } = useDriver();

  const [ticker, setTicker] = useState(0);

  useEffect(() => {
    if (!isToday) return;
    const interval = setInterval(() => {
      setTicker((prev) => prev + 1);
    }, 15_000);
    return () => clearInterval(interval);
  }, [isToday]);

  const items = useMemo(
    () =>
      buildGatewayAlertItems({
        ritases,
        drivers,
        selectedDate,
        today,
        dismissedIds,
        includeFinished,
        excludeArrived,
      }),
    [
      ritases,
      drivers,
      selectedDate,
      today,
      dismissedIds,
      includeFinished,
      excludeArrived,
      ticker,
    ]
  );

  return {
    items,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
    isToday,
    isHistorical: selectedDate < today,
    selectedDate,
    today,
    hasCritical: items.some((item) => item.isOverdue),
  };
}

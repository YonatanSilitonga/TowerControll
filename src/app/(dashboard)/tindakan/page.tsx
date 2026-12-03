"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
  Wrench,
  X,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useAdminRitase } from "@/hooks/use-admin-ritase";
import {
  useDriverPickups,
  useForceFinishDriverPickup,
  useForceFinishRitase,
  useTrackingMap,
} from "@/hooks/use-tracking";
import { todayWIB } from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { AdminRitaseItem, DriverPickupItem } from "@/types/armada";

const CANCELLED_STATUSES = new Set(["batal", "dibatalkan", "cancelled", "canceled"]);

type ConfirmTarget =
  | { kind: "pickup"; item: DriverPickupItem }
  | { kind: "ritase"; item: AdminRitaseItem };

function pickupStatusBadge(status: string) {
  const s = (status || "").toLowerCase();
  if (s === "menuju_gudang") return { label: "Menuju Gudang", cls: "bg-amber-100 text-amber-800 border-amber-200" };
  if (s === "menuju_seller") return { label: "Menuju Seller", cls: "bg-blue-100 text-blue-800 border-blue-200" };
  if (s === "selesai") return { label: "Selesai", cls: "bg-emerald-100 text-emerald-800 border-emerald-200" };
  return { label: status || "Standby", cls: "bg-slate-100 text-slate-700 border-slate-200" };
}

export default function TindakanDeveloperPage() {
  const role = useAuthStore((s) => s.user?.role);
  const [tab, setTab] = useState<"pickup" | "ritase">("pickup");
  const [showAllPickup, setShowAllPickup] = useState(false);
  const [tanggalRitase, setTanggalRitase] = useState(() => todayWIB());
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);
  const [catatan, setCatatan] = useState("HP driver mati / lupa klik selesai");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const {
    data: pickups,
    isLoading: loadingPickups,
    isFetching: fetchingPickups,
    refetch: refetchPickups,
  } = useDriverPickups();

  const { data: trackingMap, refetch: refetchTrackingMap } = useTrackingMap();

  const {
    data: ritases,
    isLoading: loadingRitases,
    isFetching: fetchingRitases,
    refetch: refetchRitases,
  } = useAdminRitase(tanggalRitase);

  const forceFinishPickup = useForceFinishDriverPickup();
  const forceFinishRitase = useForceFinishRitase();

  const mapPickupAnomalyNames = useMemo(() => {
    const names = new Set<string>();
    for (const v of trackingMap?.vehicles ?? []) {
      const s = (v.status || "").toLowerCase();
      if (
        v.role_driver === "driver_pickup" &&
        s !== "selesai" &&
        s !== "standby" &&
        s !== "sampai_gudang" &&
        s !== "sampai di gudang"
      ) {
        if (v.nama_driver) names.add(v.nama_driver.trim().toLowerCase());
      }
    }
    return names;
  }, [trackingMap]);

  const activePickups = useMemo(() => {
    if (!pickups) return [];
    if (showAllPickup) return pickups;
    return pickups.filter((p) => {
      const s = (p.status || "").toLowerCase();
      const isAnomaliMap = mapPickupAnomalyNames.has((p.nama_driver || "").trim().toLowerCase());
      return (s !== "selesai" && s !== "standby") || p.jumlah_barang > 0 || isAnomaliMap;
    });
  }, [pickups, showAllPickup, mapPickupAnomalyNames]);

  const unfinishedRitases = useMemo(() => {
    if (!ritases) return [];
    return ritases.filter((r) => {
      const s = (r.status || "").toLowerCase();
      return s !== "selesai" && !CANCELLED_STATUSES.has(s);
    });
  }, [ritases]);

  if (role !== "developer") {
    return (
      <div className="space-y-4">
        <PageHeader title="Tindakan Developer" description="Halaman khusus role Developer." />
        <Card className="border-rose-200 bg-rose-50/70">
          <CardContent className="flex items-center gap-3 p-5 text-sm text-rose-800">
            <ShieldAlert className="h-5 w-5 shrink-0 text-rose-600" />
            <span>Akses ditolak. Halaman ini hanya dapat diakses oleh akun dengan role Developer.</span>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isSubmitting = forceFinishPickup.isPending || forceFinishRitase.isPending;

  async function handleConfirm() {
    if (!confirmTarget) return;
    setFeedback(null);
    try {
      if (confirmTarget.kind === "pickup") {
        const res = await forceFinishPickup.mutateAsync({
          idUser: confirmTarget.item.id_user,
          nama_driver: confirmTarget.item.nama_driver,
          plat_nomor: confirmTarget.item.plat_nomor,
          catatan,
        });
        setFeedback({ type: "ok", text: res.message || "Perjalanan driver pickup berhasil diselesaikan." });
      } else {
        const res = await forceFinishRitase.mutateAsync({
          idRitase: confirmTarget.item.id_ritase,
          catatan,
        });
        setFeedback({ type: "ok", text: res.message || "Ritase berhasil diselesaikan." });
      }
      setConfirmTarget(null);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyelesaikan perjalanan.",
      });
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Tindakan Developer"
        description="Penyelesaian paksa perjalanan Driver Pickup maupun Ritase Reguler jika driver lupa menekan selesai atau kendala perangkat."
      />

      {feedback && (
        <div
          className={cn(
            "flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium",
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="rounded p-1 hover:bg-black/5"
            aria-label="Tutup notifikasi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1">
          <button
            type="button"
            onClick={() => setTab("pickup")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all",
              tab === "pickup"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Package className="h-3.5 w-3.5 text-blue-600" />
            <span>Driver Pickup</span>
            <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] text-blue-700">
              {pickups?.filter((p) => {
                const s = (p.status || "").toLowerCase();
                const isAnomaliMap = mapPickupAnomalyNames.has((p.nama_driver || "").trim().toLowerCase());
                return (s !== "selesai" && s !== "standby") || p.jumlah_barang > 0 || isAnomaliMap;
              }).length ?? 0}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setTab("ritase")}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-all",
              tab === "ritase"
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Truck className="h-3.5 w-3.5 text-amber-600" />
            <span>Ritase Reguler / Gateway</span>
            <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
              {unfinishedRitases.length}
            </span>
          </button>
        </div>

        {tab === "pickup" ? (
          <div className="flex items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={showAllPickup}
                onChange={(e) => setShowAllPickup(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Tampilkan semua driver pickup</span>
            </label>
            <button
              type="button"
              onClick={() => {
                refetchPickups();
                refetchTrackingMap();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", fetchingPickups && "animate-spin")} />
              <span>Muat Ulang</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                type="date"
                value={tanggalRitase}
                onChange={(e) => setTanggalRitase(e.target.value)}
                className="h-8 w-40 pl-8 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => refetchRitases()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", fetchingRitases && "animate-spin")} />
              <span>Muat Ulang</span>
            </button>
          </div>
        )}
      </div>

      {/* Content Tab: Driver Pickup */}
      {tab === "pickup" && (
        <Card>
          <CardContent className="p-0">
            {loadingPickups ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : activePickups.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Tidak ada Driver Pickup yang sedang menggantung / belum selesai.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activePickups.map((item) => {
                  const badge = pickupStatusBadge(item.status);
                  const alreadyDone = (item.status || "").toLowerCase() === "selesai";
                  return (
                    <div
                      key={`${item.id_user}-${item.nama_driver}`}
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">{item.nama_driver}</span>
                          {item.plat_nomor && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                              {item.plat_nomor}
                            </span>
                          )}
                          <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold", badge.cls)}>
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Seller: <span className="font-medium text-slate-700">{item.asal_seller || "-"}</span> · AWB:{" "}
                          <span className="font-semibold text-slate-800">{formatNumber(item.jumlah_barang)}</span> · Ecer:{" "}
                          <span className="font-semibold text-slate-800">{formatNumber(item.ecer ?? 0)}</span> · HV:{" "}
                          <span className="font-semibold text-slate-800">{formatNumber(item.high_value ?? 0)}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={alreadyDone}
                        onClick={() => {
                          setCatatan("HP driver mati / lupa klik selesai di gudang");
                          setConfirmTarget({ kind: "pickup", item });
                        }}
                        className={cn(
                          "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors",
                          alreadyDone
                            ? "cursor-not-allowed bg-slate-100 text-slate-400"
                            : "bg-rose-600 text-white hover:bg-rose-700"
                        )}
                      >
                        <Wrench className="h-3.5 w-3.5" />
                        <span>{alreadyDone ? "Sudah Selesai" : "Selesaikan Perjalanan"}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Content Tab: Ritase Reguler */}
      {tab === "ritase" && (
        <Card>
          <CardContent className="p-0">
            {loadingRitases ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : unfinishedRitases.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                Tidak ada ritase reguler yang belum selesai pada tanggal {tanggalRitase}.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {unfinishedRitases.map((item) => (
                  <div
                    key={item.id_ritase}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{item.nama_driver}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                          {item.nopol}
                        </span>
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                          Rit {item.ritase_ke}
                        </span>
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                          {item.status}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Kode: <span className="font-mono text-slate-700">{item.kode_ritase}</span> · Tujuan:{" "}
                        <span className="font-medium text-slate-700">{item.nama_drop_point}</span> · Batas:{" "}
                        <span className="font-semibold text-slate-800">{item.jam_selesai || "-"}</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setCatatan("Driver tidak bisa menyelesaikan di aplikasi");
                        setConfirmTarget({ kind: "ritase", item });
                      }}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-rose-700"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      <span>Selesaikan Ritase</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Modal Konfirmasi */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="rounded-lg bg-rose-100 p-2 text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {confirmTarget.kind === "pickup"
                      ? "Konfirmasi Selesaikan Driver Pickup"
                      : "Konfirmasi Selesaikan Ritase"}
                  </h3>
                  <p className="text-xs text-slate-500">Tindakan ini khusus role Developer.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs text-slate-700">
              <div className="rounded-lg bg-slate-50 p-3">
                {confirmTarget.kind === "pickup" ? (
                  <>
                    <p className="font-bold text-slate-900">{confirmTarget.item.nama_driver}</p>
                    <p className="text-slate-500">
                      Status saat ini: <span className="font-semibold">{confirmTarget.item.status}</span> → akan diubah menjadi{" "}
                      <span className="font-semibold text-emerald-700">Selesai (di Gudang)</span>.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-slate-900">
                      {confirmTarget.item.nama_driver} ({confirmTarget.item.nopol}) · Rit {confirmTarget.item.ritase_ke}
                    </p>
                    <p className="text-slate-500">
                      Tujuan: {confirmTarget.item.nama_drop_point} → akan ditandai{" "}
                      <span className="font-semibold text-emerald-700">Selesai</span>.
                    </p>
                  </>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Alasan / Catatan</label>
                <Input
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Contoh: HP driver mati / lupa klik selesai"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setConfirmTarget(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleConfirm}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Ya, Selesaikan Sekarang</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

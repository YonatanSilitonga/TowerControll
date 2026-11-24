"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, X } from "lucide-react";
import { AlertBanner } from "@/components/ui/alert-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUpdateVehicleCapacity, useUtilisasiVehicles } from "@/hooks/use-utilisasi";
import { cn } from "@/lib/utils";
import type { UtilisasiVehicleCapacity } from "@/types/utilisasi";

interface Props {
  open: boolean;
  onClose: () => void;
}

function unitOf(metric: UtilisasiVehicleCapacity["metric"]) {
  return metric === "koli" ? "koli" : "AWB";
}

export function VehicleCapacityModal({ open, onClose }: Props) {
  const vehiclesQuery = useUtilisasiVehicles(open);
  const updateCapacity = useUpdateVehicleCapacity();
  const [drafts, setDrafts] = useState<Record<number, { min: string; max: string }>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) return;
    setDrafts({});
    setError(null);
    setSavingId(null);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const vehicles = vehiclesQuery.data ?? [];
  const queryError =
    vehiclesQuery.error instanceof Error
      ? vehiclesQuery.error.message
      : "Gagal memuat data kendaraan.";

  const handleSave = async (vehicle: UtilisasiVehicleCapacity) => {
    const draft = drafts[vehicle.id_kendaraan];
    const min = Number(draft?.min ?? vehicle.capacity_min);
    const max = Number(draft?.max ?? vehicle.capacity_max);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min <= 0 || max <= 0) {
      setError("Kapasitas minimum dan maksimum harus berupa angka lebih dari 0.");
      return;
    }
    if (min > max) {
      setError("Kapasitas minimum tidak boleh lebih besar dari maksimum.");
      return;
    }

    setError(null);
    setSavingId(vehicle.id_kendaraan);
    try {
      await updateCapacity.mutateAsync({ id: vehicle.id_kendaraan, min, max });
      setDrafts((prev) => ({
        ...prev,
        [vehicle.id_kendaraan]: { min: String(min), max: String(max) },
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan kapasitas kendaraan.");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border bg-card shadow-xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-[#0c1e3a] dark:text-white">
              Muatan per Truk
            </p>
            <p className="text-xs text-slate-400">
              Atur rentang muatan minimum–maksimum per truk. Max menjadi penyebut utilisasi, min menjadi
              batas bawah status Optimal. Hanya kendaraan aktif yang ditampilkan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
            aria-label="Tutup"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          {error ? (
            <div className="px-5 pt-3">
              <AlertBanner type="error" message={error} />
            </div>
          ) : null}

          {vehiclesQuery.isLoading ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">Memuat data kendaraan...</p>
          ) : vehiclesQuery.isError ? (
            <div className="space-y-3 px-5 py-6">
              <AlertBanner type="error" message={queryError} />
              <div className="flex justify-center">
                <Button type="button" variant="outline" size="sm" onClick={() => vehiclesQuery.refetch()}>
                  Coba lagi
                </Button>
              </div>
            </div>
          ) : vehicles.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-slate-400">
              Belum ada kendaraan aktif.
            </p>
          ) : (
            <table className="min-w-full text-sm">
              <thead className="sticky top-0 z-10 bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500 dark:bg-slate-900">
                <tr>
                  <th className="py-2 pl-5 pr-3 text-left font-semibold">Plat</th>
                  <th className="px-2 py-2 text-left font-semibold">Jenis</th>
                  <th className="px-2 py-2 text-right font-semibold">Min</th>
                  <th className="px-2 py-2 text-left font-semibold">Max</th>
                  <th className="py-2 pl-3 pr-5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => {
                  const draft = drafts[vehicle.id_kendaraan];
                  const minValue = draft?.min ?? String(vehicle.capacity_min);
                  const maxValue = draft?.max ?? String(vehicle.capacity_max);
                  const minParsed = Number(minValue);
                  const maxParsed = Number(maxValue);
                  const valid =
                    Number.isFinite(minParsed) &&
                    Number.isFinite(maxParsed) &&
                    minParsed > 0 &&
                    maxParsed > 0;
                  const ordered = valid && minParsed <= maxParsed;
                  const dirty =
                    ordered &&
                    (minParsed !== vehicle.capacity_min || maxParsed !== vehicle.capacity_max);
                  const invalidRange = valid && minParsed > maxParsed;
                  const saving = savingId === vehicle.id_kendaraan;
                  const unit = unitOf(vehicle.metric);

                  return (
                    <tr
                      key={vehicle.id_kendaraan}
                      className="border-b border-slate-100 last:border-b-0 dark:border-slate-800"
                    >
                      <td className="py-2 pl-5 pr-3">
                        <p className="font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {vehicle.plat_nomor || "—"}
                        </p>
                      </td>
                      <td className="px-2 py-2">
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {vehicle.jenis_kendaraan || "—"}
                        </p>
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">{unit}</p>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={minValue}
                            disabled={savingId !== null}
                            onChange={(e) => {
                              setError(null);
                              setDrafts((prev) => ({
                                ...prev,
                                [vehicle.id_kendaraan]: { min: e.target.value, max: maxValue },
                              }));
                            }}
                            className={cn(
                              "h-8 w-20 text-right font-mono text-xs tabular-nums",
                              invalidRange && "border-rose-400 focus-visible:ring-rose-200"
                            )}
                            aria-label={`Kapasitas minimum ${vehicle.plat_nomor}`}
                            aria-invalid={invalidRange}
                          />
                          <span className="text-[10px] text-slate-400">{unit}</span>
                        </div>
                      </td>
                      <td className="px-2 py-2">
                        <div className="flex items-center gap-1.5">
                          <Input
                            type="number"
                            min={1}
                            inputMode="numeric"
                            value={maxValue}
                            disabled={savingId !== null}
                            onChange={(e) => {
                              setError(null);
                              setDrafts((prev) => ({
                                ...prev,
                                [vehicle.id_kendaraan]: { min: minValue, max: e.target.value },
                              }));
                            }}
                            className={cn(
                              "h-8 w-24 text-right font-mono text-xs tabular-nums",
                              invalidRange && "border-rose-400 focus-visible:ring-rose-200"
                            )}
                            aria-label={`Kapasitas maksimum ${vehicle.plat_nomor}`}
                            aria-invalid={invalidRange}
                          />
                          <span className="text-[10px] text-slate-400">{unit}</span>
                        </div>
                      </td>
                      <td className="py-2 pl-3 pr-5 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant={dirty ? "default" : "outline"}
                          disabled={!dirty || savingId !== null}
                          onClick={() => handleSave(vehicle)}
                          title={invalidRange ? "Minimum tidak boleh lebih besar dari maksimum" : undefined}
                        >
                          {saving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Save className="h-3.5 w-3.5" />
                          )}
                          <span className="hidden sm:inline">Simpan</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        <div className="border-t px-5 py-3">
          <p className="text-[10px] text-slate-400">
            Status Optimal jika persentase berada di antara min/max dan 100%. Minimum tidak boleh lebih
            besar dari maksimum.
          </p>
        </div>
      </div>
    </div>
  );
}

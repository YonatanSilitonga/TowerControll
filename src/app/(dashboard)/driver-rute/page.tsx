"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  ChevronDown,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Route,
  Search,
  Store,
  Truck,
} from "lucide-react";
import { RuteStepper } from "@/components/armada/rute-stepper";
import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useRitase, useRitaseDetail } from "@/hooks/use-armada";
import { useAllDriverPickupHistory } from "@/hooks/use-tracking";
import { formatDayLabel, todayWIB } from "@/lib/day-category";
import { cn, formatNumber } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { DriverPickupLog, Ritase } from "@/types/armada";

interface PickupStop {
  seller: string;
  awb: number;
  koli: number;
  time: string;
}

interface RouteGroup {
  key: string;
  nama: string;
  plat: string;
  ritases: Ritase[];
  pickups: DriverPickupLog[];
  stops: PickupStop[];
}

function normalizeName(value?: string | null): string {
  return (value ?? "").trim().toLowerCase();
}

function sellerParts(raw?: string | null): string[] {
  const parts = (raw ?? "")
    .split(/[,;|]/)
    .map((part) => part.trim())
    .filter((part) => part && part.toLowerCase() !== "gudang");
  return Array.from(new Set(parts));
}

function clock(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

function buildPickupStops(logs: DriverPickupLog[]): PickupStop[] {
  const sorted = [...logs].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
  const sessions: { key: string; last: number; stop: PickupStop }[] = [];
  const index = new Map<string, number>();

  for (const log of sorted) {
    const sellers = sellerParts(log.asal_seller);
    const driver = normalizeName(log.nama_driver);
    const tanggal = (log.tanggal ?? "").slice(0, 10);
    const created = new Date(log.created_at).getTime();
    if (Number.isNaN(created)) continue;

    for (const seller of sellers) {
      const key = `${driver}|${normalizeName(seller)}|${tanggal}`;
      const existing = index.get(key);
      if (existing != null && created - sessions[existing].last <= 30 * 60 * 1000) {
        const stop = sessions[existing].stop;
        sessions[existing].last = created;
        stop.awb = Math.max(stop.awb, log.jumlah_barang ?? 0);
        stop.koli = Math.max(stop.koli, log.koli ?? 0);
        stop.time = log.created_at;
        continue;
      }
      index.set(key, sessions.length);
      sessions.push({
        key,
        last: created,
        stop: {
          seller,
          awb: log.jumlah_barang ?? 0,
          koli: log.koli ?? 0,
          time: log.created_at,
        },
      });
    }
  }

  return sessions.map((session) => session.stop);
}

function RitaseRute({ ritase }: { ritase: Ritase }) {
  const detail = useRitaseDetail(ritase.id_ritase);
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <p className="text-[11px] font-semibold text-slate-800">
          {ritase.kode_ritase || `Ritase ${ritase.id_ritase}`}
          <span className="ml-1.5 font-normal text-slate-500">
            Rit {ritase.ritase_ke ?? "—"}
          </span>
        </p>
        <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-500 ring-1 ring-slate-200">
          {ritase.status || "—"}
        </span>
      </div>
      <p className="mt-0.5 text-[10px] text-slate-500">
        {formatNumber(ritase.total_awb ?? 0)} AWB · {formatNumber(ritase.total_koli ?? 0)} koli
        {ritase.nama_seller ? ` · ${ritase.nama_seller}` : ""}
      </p>
      <div className="mt-2">
        {detail.isLoading ? (
          <Skeleton className="h-10 w-full rounded-lg" />
        ) : (
          <RuteStepper stops={detail.data?.stops ?? []} />
        )}
      </div>
    </div>
  );
}

function PickupRute({ stops }: { stops: PickupStop[] }) {
  if (stops.length === 0) {
    return <p className="text-[11px] text-slate-400">Belum ada titik pickup.</p>;
  }
  return (
    <div className="flex flex-wrap items-stretch gap-2">
      {stops.map((stop, index) => (
        <div key={`${stop.seller}-${index}`} className="flex items-center gap-2">
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5">
            <p className="max-w-[180px] truncate text-[11px] font-semibold text-amber-900">
              {stop.seller || "Gudang"}
            </p>
            <p className="text-[9px] text-amber-700">
              {formatNumber(stop.awb)} AWB · {clock(stop.time)} WIB
            </p>
          </div>
          {index < stops.length - 1 && <span className="text-slate-300">→</span>}
        </div>
      ))}
    </div>
  );
}

export default function DriverRutePage() {
  const role = useAuthStore((s) => s.user?.role);
  const [tanggal, setTanggal] = useState(todayWIB);
  const [q, setQ] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);

  const ritaseQuery = useRitase(tanggal, tanggal);
  const pickupQuery = useAllDriverPickupHistory({ tanggal, limit: 1000 });

  const groups = useMemo(() => {
    const byDriver = new Map<string, RouteGroup>();

    const ensure = (name: string, plat?: string) => {
      const key = normalizeName(name) || "tanpa-nama";
      const existing = byDriver.get(key);
      if (existing) {
        if (!existing.plat && plat) existing.plat = plat;
        return existing;
      }
      const group: RouteGroup = {
        key,
        nama: name || "Tanpa Nama",
        plat: plat ?? "",
        ritases: [],
        pickups: [],
        stops: [],
      };
      byDriver.set(key, group);
      return group;
    };

    for (const ritase of ritaseQuery.data ?? []) {
      const group = ensure(ritase.nama_driver, ritase.plat_nomor);
      group.ritases.push(ritase);
    }

    const pickupByDriver = new Map<string, DriverPickupLog[]>();
    for (const log of pickupQuery.data ?? []) {
      const group = ensure(log.nama_driver, log.plat_nomor);
      group.pickups.push(log);
      const key = normalizeName(log.nama_driver) || "tanpa-nama";
      const logs = pickupByDriver.get(key) ?? [];
      logs.push(log);
      pickupByDriver.set(key, logs);
    }

    for (const [key, logs] of pickupByDriver) {
      const group = byDriver.get(key);
      if (group) group.stops = buildPickupStops(logs);
    }

    return Array.from(byDriver.values()).sort((a, b) => {
      const countA = a.ritases.length + a.stops.length;
      const countB = b.ritases.length + b.stops.length;
      return countB - countA || a.nama.localeCompare(b.nama);
    });
  }, [ritaseQuery.data, pickupQuery.data]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return groups;
    return groups.filter(
      (group) =>
        group.nama.toLowerCase().includes(needle) ||
        group.plat.toLowerCase().includes(needle)
    );
  }, [groups, q]);

  const totalRitase = groups.reduce((total, group) => total + group.ritases.length, 0);
  const totalPickup = groups.reduce((total, group) => total + group.stops.length, 0);
  const totalPickupAWB = groups.reduce(
    (total, group) => total + group.stops.reduce((sum, stop) => sum + stop.awb, 0),
    0
  );

  const isLoading = ritaseQuery.isLoading || pickupQuery.isLoading;
  const isFetching = ritaseQuery.isFetching || pickupQuery.isFetching;

  if (role !== "direktur" && role !== "tower_control" && role !== "developer") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Driver & Rute"
          description="Pantau rute ritase dan titik pickup driver dalam satu halaman."
        />
        <UnderConstruction />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-16">
      <PageHeader
        title="Driver & Rute"
        description="Pantau rute ritase reguler dan titik pickup seller per driver pada tanggal terpilih."
        crumbs={[{ label: "Business Insight", href: "/" }, { label: "Driver & Rute" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Calendar className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                type="date"
                value={tanggal}
                onChange={(event) => setTanggal(event.target.value || todayWIB())}
                className="h-9 w-[150px] pl-8"
                aria-label="Tanggal rute"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                void ritaseQuery.refetch();
                void pickupQuery.refetch();
              }}
              disabled={isFetching}
            >
              {isFetching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Muat ulang
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        <Card className="rounded-xl border-slate-200/80 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Driver / Rute
            </p>
            <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">
              {formatNumber(groups.length)}
            </p>
            <p className="text-[11px] text-slate-500">{formatDayLabel(tanggal)}</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-slate-200/80 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Ritase Reguler
            </p>
            <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">
              {formatNumber(totalRitase)}
            </p>
            <p className="text-[11px] text-slate-500">jadwal ritase</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-slate-200/80 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Titik Pickup
            </p>
            <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">
              {formatNumber(totalPickup)}
            </p>
            <p className="text-[11px] text-slate-500">seller dikunjungi</p>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-slate-200/80 shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              AWB Pickup
            </p>
            <p className="mt-2 text-2xl font-black tabular-nums text-slate-900">
              {formatNumber(totalPickupAWB)}
            </p>
            <p className="text-[11px] text-slate-500">dedup sesi 30 menit</p>
          </CardContent>
        </Card>
      </div>

      <Card className="overflow-hidden rounded-xl border-slate-200 shadow-sm">
        <CardHeader className="flex flex-col gap-2 px-3.5 pb-2 pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Route className="h-4 w-4 text-slate-500" />
              Rute per Driver
            </CardTitle>
            <p className="mt-0.5 text-[10px] text-slate-500">
              Klik kartu driver untuk melihat urutan rute dan titik pickup.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <Input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Cari driver / plat..."
              className="h-9 pl-8"
            />
          </div>
        </CardHeader>
        <CardContent className="space-y-2 p-3">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-16 w-full rounded-lg" />
            ))
          ) : filtered.length === 0 ? (
            <p className="py-10 text-center text-[12px] text-slate-400">
              {groups.length === 0
                ? "Belum ada rute atau pickup pada tanggal ini."
                : "Tidak ada driver yang cocok dengan pencarian."}
            </p>
          ) : (
            filtered.map((group) => {
              const open = expanded === group.key;
              return (
                <div
                  key={group.key}
                  className={cn(
                    "rounded-lg border border-slate-100 transition-colors",
                    open ? "bg-slate-50/70" : "bg-white hover:bg-slate-50/60"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setExpanded(open ? null : group.key)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0c1e3a] text-white">
                      <Truck className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-semibold text-slate-800">
                        {group.nama}
                      </p>
                      <p className="truncate text-[10px] text-slate-500">
                        {group.plat || "Tanpa plat"} ·{" "}
                        {formatNumber(group.ritases.length)} ritase ·{" "}
                        {formatNumber(group.stops.length)} pickup
                      </p>
                    </div>
                    {group.ritases.length > 0 && (
                      <span className="hidden rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-semibold text-blue-700 sm:inline">
                        Reguler
                      </span>
                    )}
                    {group.stops.length > 0 && (
                      <span className="hidden rounded bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700 sm:inline">
                        Pickup
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-slate-400 transition-transform",
                        open && "rotate-180"
                      )}
                    />
                  </button>

                  {open && (
                    <div className="space-y-3 border-t border-slate-100 px-3 py-3">
                      {group.ritases.length > 0 && (
                        <div>
                          <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <MapPin className="h-3 w-3" /> Rute ritase
                          </p>
                          <div className="space-y-2">
                            {group.ritases.map((ritase) => (
                              <RitaseRute key={ritase.id_ritase} ritase={ritase} />
                            ))}
                          </div>
                        </div>
                      )}

                      {group.stops.length > 0 && (
                        <div>
                          <p className="mb-1.5 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            <Store className="h-3 w-3" /> Titik pickup seller
                          </p>
                          <PickupRute stops={group.stops} />
                        </div>
                      )}

                      {group.stops.length > 0 && (
                        <p className="flex items-center gap-1 text-[10px] text-slate-500">
                          <Package className="h-3 w-3" />
                          Total AWB pickup:{" "}
                          <span className="font-bold text-slate-800">
                            {formatNumber(
                              group.stops.reduce((total, stop) => total + stop.awb, 0)
                            )}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}

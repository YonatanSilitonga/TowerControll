"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  History,
  Inbox,
  RefreshCw,
  Truck,
  Warehouse,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/stores/auth-store";
import { swal } from "@/lib/swal";
import { cn } from "@/lib/utils";
import {
  useConfirmGudangPickup,
  useGudangKonfirmasi,
  useGudangPending,
  useGudangRitase,
  useInputGudangMuatan,
  type GudangPendingGroup,
  type GudangRitaseCandidate,
  type GudangRiwayatItem,
} from "@/hooks/use-gudang-muatan";

const toInt = (v: unknown): number => {
  if (typeof v === "number" && Number.isFinite(v)) return Math.trunc(v);
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : 0;
};

const stopContextCardLabel = (isStart?: boolean, namaSebelum?: string) => {
  if (isStart) return "Muat sebelum berangkat";
  const prev = namaSebelum?.trim();
  return prev ? `Setelah dari ${prev}` : "Titik muat";
};

const candidateOptionLabel = (r: GudangRitaseCandidate) => {
  const driver = r.nama_driver?.trim() || "-";
  const stopLabel = r.is_start
    ? "muat sebelum berangkat"
    : r.nama_sebelum?.trim()
      ? `setelah dari ${r.nama_sebelum.trim()}`
      : "titik muat";
  return `Rit ${r.ritase_ke} • ${driver} — ${stopLabel}`;
};

const waktuFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
});

const formatWaktu = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : waktuFormatter.format(date);
};

function NumField({
  label,
  value,
  onChange,
  min = 0,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] font-semibold text-slate-500">{label}</Label>
      <Input
        type="number"
        min={min}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Math.max(min, toInt(e.target.value)))}
        className="h-10 text-sm tabular-nums"
      />
    </div>
  );
}

function JktField({
  title,
  value,
  onChange,
}: {
  title: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-slate-700">{title}</p>
      <NumField label="JKT" value={value} onChange={onChange} />
    </div>
  );
}

function ManualNumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-[11px] font-semibold text-slate-500">{label}</Label>
      <Input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
        className="h-10 text-sm tabular-nums"
      />
    </div>
  );
}

function ManualJktField({
  title,
  value,
  onChange,
}: {
  title: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-slate-700">{title}</p>
      <ManualNumField label="JKT" value={value} onChange={onChange} />
    </div>
  );
}

const chipTone = {
  violet: "border-violet-100 bg-violet-50 text-violet-700",
  blue: "border-blue-100 bg-blue-50 text-blue-700",
  amber: "border-amber-100 bg-amber-50 text-amber-700",
  rose: "border-rose-100 bg-rose-50 text-rose-700",
} as const;

function SummaryChip({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: keyof typeof chipTone;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold",
        chipTone[tone]
      )}
    >
      <span className="opacity-75">{label}</span>
      <span className="font-bold tabular-nums">{value}</span>
    </span>
  );
}

function PanelHeader({
  icon: Icon,
  title,
  description,
  right,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  right?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0c1e3a]/5 text-[#0c1e3a]">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900">{title}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>
        </div>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}

export default function GudangPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "koor_gudang") {
    return (
      <div>
        <PageHeader
          title="Gudang"
          description="Kelola stok, inbound/outbound, dan produktivitas gudang."
          crumbs={[{ label: "Gudang" }]}
        />
        <UnderConstruction />
      </div>
    );
  }

  return <GudangInputPanel />;
}

function GudangInputPanel() {
  const pendingQ = useGudangPending();
  const konfirmasiQ = useGudangKonfirmasi();
  const ritaseQ = useGudangRitase();
  const inputMut = useInputGudangMuatan();

  const pending = useMemo(
    () => (Array.isArray(pendingQ.data) ? pendingQ.data : []),
    [pendingQ.data]
  );
  const riwayat = useMemo(
    () => konfirmasiQ.data?.riwayat ?? [],
    [konfirmasiQ.data]
  );
  const ritases = useMemo(
    () => (Array.isArray(ritaseQ.data) ? ritaseQ.data : []),
    [ritaseQ.data]
  );

  const [selectedStopId, setSelectedStopId] = useState(0);
  const [koliJkt, setKoliJkt] = useState("");
  const [ecerJkt, setEcerJkt] = useState("");
  const [hvKoli, setHvKoli] = useState("");
  const [hvEcer, setHvEcer] = useState("");
  const [catatan, setCatatan] = useState("");

  const selectedCandidate = useMemo(
    () => ritases.find((r) => r.id_stop === selectedStopId),
    [ritases, selectedStopId]
  );

  const totalKoliInput = toInt(koliJkt);
  const totalInput =
    totalKoliInput + toInt(ecerJkt) + toInt(hvKoli) + toInt(hvEcer);

  const isLoading = konfirmasiQ.isLoading || pendingQ.isLoading || ritaseQ.isLoading;
  const hasError = konfirmasiQ.isError || pendingQ.isError || ritaseQ.isError;

  const reload = () => {
    void pendingQ.refetch();
    void konfirmasiQ.refetch();
    void ritaseQ.refetch();
  };

  const handleSubmit = async () => {
    if (!selectedCandidate) {
      swal.error("Pilih driver/ritase terlebih dahulu.");
      return;
    }
    if (totalInput <= 0) {
      swal.error("Isi minimal salah satu angka muatan (Koli/Ecer/HV).");
      return;
    }
    const ok = await swal.confirm(
      "Simpan muatan?",
      `Rit ${selectedCandidate.ritase_ke} Outgoing untuk ${selectedCandidate.nama_driver || "driver"} — ${totalKoliInput} koli akan dicatat.`,
      "Ya, simpan"
    );
    if (!ok) return;
    try {
      await inputMut.mutateAsync({
        id_ritase: selectedCandidate.id_ritase,
        id_stop: selectedCandidate.id_stop,
        jenis_ritase: selectedCandidate.jenis_ritase ?? "outgoing",
        ritase_ke: selectedCandidate.ritase_ke,
        catatan: catatan.trim() || undefined,
        koli_jkt: totalKoliInput,
        koli_seg: 0,
        koli_btn: 0,
        ecer_jkt: toInt(ecerJkt),
        ecer_seg: 0,
        ecer_btn: 0,
        koli_hv: toInt(hvKoli),
        ecer_hv: toInt(hvEcer),
      });
      swal.success("Data muatan berhasil disimpan!");
      setKoliJkt("");
      setEcerJkt("");
      setHvKoli("");
      setHvEcer("");
      setCatatan("");
    } catch (e: any) {
      swal.error(e?.message ?? "Gagal menyimpan data muatan.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4">
      <PageHeader
        title="Gudang"
        description="Catat muatan outgoing dan konfirmasi pengambilan driver dalam satu layar."
        crumbs={[{ label: "Gudang" }]}
      />

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(340px,410px)_minmax(0,1fr)]">
        <Card className="min-w-0 overflow-hidden rounded-xl border-slate-200 shadow-sm xl:sticky xl:top-16">
          <div className="h-1 bg-gradient-to-r from-[#0c1e3a] via-blue-600 to-sky-400" />
          <CardHeader className="pb-3">
            <PanelHeader
              icon={Warehouse}
              title="Input Muatan Outgoing"
              description="Pilih driver/ritase tujuan, catat muatan, lalu simpan. Data langsung tampil di peta."
            />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-slate-500">
                Driver / Ritase
              </Label>
              <Select
                value={selectedCandidate ? String(selectedCandidate.id_stop) : ""}
                onValueChange={(v) => setSelectedStopId(toInt(v))}
              >
                <SelectTrigger
                  aria-label="Pilih driver dan ritase"
                  className="h-auto min-h-10 w-full whitespace-normal rounded-lg bg-white py-2 text-left text-sm font-semibold leading-snug [&>span]:line-clamp-none [&>span]:whitespace-normal"
                >
                  <SelectValue placeholder="Pilih driver" />
                </SelectTrigger>
                <SelectContent className="max-w-[calc(100vw-2rem)]">
                  {ritases.map((r) => (
                    <SelectItem
                      key={r.id_stop}
                      value={String(r.id_stop)}
                      className="whitespace-normal py-2 leading-snug"
                    >
                      {candidateOptionLabel(r)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!ritaseQ.isLoading && ritases.length === 0 && (
                <p className="text-xs leading-relaxed text-amber-700">
                  Belum ada driver/ritase outgoing tujuan JKT yang punya stop di gudang ini hari ini.
                </p>
              )}
            </div>

            {selectedCandidate && (
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="rounded-md bg-[#0c1e3a] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0c1e3a]">
                  Rit {selectedCandidate.ritase_ke}
                </Badge>
                <Badge
                  variant="outline"
                  className="rounded-md border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
                >
                  {selectedCandidate.plat_nomor || "-"}
                </Badge>
              </div>
            )}

            <p className="text-xs font-bold text-slate-700">Muatan masuk</p>

            <ManualJktField title="Koli" value={koliJkt} onChange={setKoliJkt} />
            <ManualJktField title="Ecer" value={ecerJkt} onChange={setEcerJkt} />

            <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
              <p className="text-xs font-bold text-slate-700">High Value</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <ManualNumField label="Koli HV" value={hvKoli} onChange={setHvKoli} />
                <ManualNumField label="Ecer HV" value={hvEcer} onChange={setHvEcer} />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-[11px] font-semibold text-slate-500">
                Catatan (opsional)
              </Label>
              <Input
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="cth. kiriman pagi"
                className="h-10 text-sm"
              />
            </div>

            <Button
              type="button"
              onClick={handleSubmit}
              disabled={inputMut.isPending || !selectedCandidate}
              className="h-10 w-full bg-[#0c1e3a] font-semibold text-white hover:bg-[#16335a]"
            >
              {inputMut.isPending ? "Menyimpan..." : "Simpan Muatan"}
            </Button>
          </CardContent>
        </Card>

        <div className="min-w-0 space-y-4">
          <Card className="min-w-0 rounded-xl border-slate-200 shadow-sm">
            <CardHeader className="pb-3">
              <PanelHeader
                icon={Truck}
                title="Konfirmasi Pengambilan"
                description="Muatan sudah terikat driver saat input. Isi jumlah yang benar-benar diambil; sisa tetap di grup."
                right={
                  !isLoading && !hasError && pending.length > 0 ? (
                    <Badge
                      variant="outline"
                      className="rounded-md border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-600"
                    >
                      {pending.length} grup
                    </Badge>
                  ) : undefined
                }
              />
            </CardHeader>
            <CardContent className="space-y-3">
              {isLoading ? (
                <GroupSkeleton />
              ) : hasError ? (
                <ErrorState onRetry={reload} />
              ) : pending.length === 0 ? (
                <EmptyState />
              ) : (
                pending.map((group) => (
                  <GroupCard key={group.id_grup} group={group} />
                ))
              )}
            </CardContent>
          </Card>

          {riwayat.length > 0 && <HistoryCard items={riwayat} />}
        </div>
      </div>
    </div>
  );
}

function GroupSkeleton() {
  return (
    <div className="space-y-3">
      {[0, 1].map((item) => (
        <div key={item} className="rounded-xl border border-slate-200 p-4">
          <div className="flex gap-2">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-28" />
          </div>
          <Skeleton className="mt-4 h-10 w-full" />
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-rose-100 bg-rose-50/60 px-6 py-8 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-800">Gagal memuat data konfirmasi</p>
      <p className="mt-1 text-xs text-slate-500">Periksa koneksi lalu coba lagi.</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onRetry}
        className="mt-3 border-rose-200 bg-white text-rose-700 hover:bg-rose-50 hover:text-rose-800"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        Coba Lagi
      </Button>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-8 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
        <Inbox className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-700">Belum ada antrean konfirmasi</p>
      <p className="mt-1 text-xs text-slate-400">
        Input muatan hari ini akan muncul di sini per grup untuk dikonfirmasi.
      </p>
    </div>
  );
}

function HistoryCard({ items }: { items: GudangRiwayatItem[] }) {
  return (
    <Card className="min-w-0 rounded-xl border-slate-200 shadow-sm">
      <CardHeader className="pb-3">
        <PanelHeader
          icon={History}
          title="Pengambilan Hari Ini"
          description={`${items.length} transaksi sudah dikonfirmasi.`}
        />
      </CardHeader>
      <CardContent className="space-y-2">
        {items.map((r) => (
          <div
            key={r.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-100 px-3 py-2.5 text-xs transition-colors hover:bg-slate-50"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-3.5 w-3.5" />
            </span>
            <span className="font-bold text-[#0c1e3a]">Rit {r.ritase_ke}</span>
            {r.grup_ke > 0 && (
              <span className="text-[11px] font-semibold text-slate-500">
                Grup {r.grup_ke}
              </span>
            )}
            <span className="font-semibold text-slate-800">
              {r.nama_driver || "Driver"}
            </span>
            <span className="text-slate-400">{r.kode_ritase}</span>
            <span className="ml-auto tabular-nums text-slate-500">
              {formatWaktu(r.created_at)}
            </span>
            <div className="flex w-full items-center gap-3 border-t border-slate-100 pt-1.5 sm:w-auto sm:border-0 sm:pt-0">
              <span className="tabular-nums font-bold text-violet-700">{r.total_koli} koli</span>
              <span className="tabular-nums text-slate-500">{r.total_ecer} ecer</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function GroupCard({ group }: { group: GudangPendingGroup }) {
  const confirmMut = useConfirmGudangPickup();
  const [catatan, setCatatan] = useState("");
  const [tKoliJkt, setTKoliJkt] = useState(0);
  const [tEcerJkt, setTEcerJkt] = useState(0);
  const [tHvKoli, setTHvKoli] = useState(0);
  const [tHvEcer, setTHvEcer] = useState(0);

  useEffect(() => {
    setTKoliJkt(group.sisa_koli_jkt);
    setTEcerJkt(group.sisa_ecer_jkt);
    setTHvKoli(group.sisa_koli_hv_jkt);
    setTHvEcer(group.sisa_ecer_hv_jkt);
  }, [
    group.id_grup,
    group.sisa_hv,
    group.sisa_koli_jkt,
    group.sisa_ecer_jkt,
    group.sisa_koli_hv_jkt,
    group.sisa_ecer_hv_jkt,
  ]);

  const confirmTotal = tKoliJkt + tEcerJkt + tHvKoli + tHvEcer;

  const handleConfirm = async () => {
    if (confirmTotal <= 0) {
      swal.error("Isi minimal salah satu jumlah yang diambil.");
      return;
    }
    if (
      tKoliJkt > group.sisa_koli_jkt ||
      tEcerJkt > group.sisa_ecer_jkt ||
      tHvKoli > group.sisa_koli_hv_jkt ||
      tHvEcer > group.sisa_ecer_hv_jkt
    ) {
      swal.error("Jumlah diambil melebihi sisa grup.");
      return;
    }

    const ok = await swal.confirm(
      "Konfirmasi pengambilan?",
      `${confirmTotal} item akan dipindahkan ke ${group.nama_driver || "driver"} (${group.plat_nomor || "-"}).`,
      "Ya, konfirmasi"
    );
    if (!ok) return;

    try {
      const res = await confirmMut.mutateAsync({
        id_grup: group.id_grup,
        diambil_koli_jkt: tKoliJkt,
        diambil_koli_seg: 0,
        diambil_koli_btn: 0,
        diambil_ecer_jkt: tEcerJkt,
        diambil_ecer_seg: 0,
        diambil_ecer_btn: 0,
        diambil_koli_hv_jkt: tHvKoli,
        diambil_koli_hv_seg: 0,
        diambil_koli_hv_btn: 0,
        diambil_ecer_hv_jkt: tHvEcer,
        diambil_ecer_hv_seg: 0,
        diambil_ecer_hv_btn: 0,
        catatan: catatan.trim() || undefined,
      });
      const sisaKoli =
        (res?.sisa?.sisa_koli ?? 0) +
        (res?.sisa?.sisa_ecer ?? 0) +
        (res?.sisa?.sisa_hv ?? 0);
      swal.success(`Berhasil! Sisa ${sisaKoli} item di grup ini.`);
      setCatatan("");
    } catch (e: any) {
      swal.error(e?.message ?? "Gagal menyimpan konfirmasi.");
    }
  };

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm",
        group.diambil_koli > 0 || group.diambil_ecer > 0 || group.diambil_hv > 0
          ? "border-l-4 border-l-sky-300"
          : "border-l-4 border-l-violet-400"
      )}
    >
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="rounded-md bg-[#0c1e3a] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0c1e3a]">
            Rit {group.ritase_ke}
          </Badge>
          <Badge
            variant="outline"
            className="rounded-md border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600"
          >
            Grup {group.grup_ke}
          </Badge>
          <Badge
            variant="outline"
            className={cn(
              "rounded-md px-2 py-0.5 text-[10px] font-semibold",
              group.diambil_koli > 0 || group.diambil_ecer > 0 || group.diambil_hv > 0
                ? "border-sky-200 bg-sky-50 text-sky-700"
                : "border-violet-200 bg-violet-50 text-violet-700"
            )}
          >
            {group.diambil_koli > 0 || group.diambil_ecer > 0 || group.diambil_hv > 0
              ? "Sebagian"
              : "Belum dikonfirmasi"}
          </Badge>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-slate-700">
          {group.nama_driver || "Driver"}{" "}
          <span className="font-normal text-slate-400">
            · {group.plat_nomor || "-"} · {group.kode_ritase}
          </span>
        </p>
        <p className="mt-1 text-[11px] font-semibold text-slate-600">
          {stopContextCardLabel(group.is_start, group.nama_sebelum)}
        </p>
        {group.catatan && (
          <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{group.catatan}</p>
        )}
      </div>

      <div className="space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          <SummaryChip label="Sisa Koli JKT" value={group.sisa_koli_jkt} tone="blue" />
          <SummaryChip label="Ecer JKT" value={group.sisa_ecer_jkt} tone="amber" />
          <SummaryChip label="Koli HV" value={group.sisa_koli_hv_jkt} tone="rose" />
          <SummaryChip label="Ecer HV" value={group.sisa_ecer_hv_jkt} tone="rose" />
        </div>

        <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-700">Jumlah diambil</p>
            <Badge
              variant="outline"
              className="rounded-md border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold tabular-nums text-slate-600"
            >
              {confirmTotal} item
            </Badge>
          </div>

          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <JktField title="Diambil Koli" value={tKoliJkt} onChange={setTKoliJkt} />
              <JktField title="Diambil Ecer" value={tEcerJkt} onChange={setTEcerJkt} />
            </div>

            <div className="rounded-lg border border-slate-100 bg-white p-3">
              <p className="text-xs font-bold text-slate-700">
                Diambil HV{" "}
                <span className="font-normal text-slate-400">
                  (sisa Koli {group.sisa_koli_hv_jkt}, Ecer {group.sisa_ecer_hv_jkt})
                </span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <NumField
                  label={`Koli HV (sisa ${group.sisa_koli_hv_jkt})`}
                  value={tHvKoli}
                  onChange={setTHvKoli}
                />
                <NumField
                  label={`Ecer HV (sisa ${group.sisa_ecer_hv_jkt})`}
                  value={tHvEcer}
                  onChange={setTHvEcer}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-[11px] font-semibold text-slate-500">
            Catatan (opsional)
          </Label>
          <Input
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            placeholder="cth. sisa untuk rit berikutnya"
            className="h-10 text-sm"
          />
        </div>

        <div className="flex justify-end">
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={confirmMut.isPending}
            className="h-10 w-full bg-[#0c1e3a] font-semibold text-white hover:bg-[#16335a] sm:w-auto"
          >
            {confirmMut.isPending ? "Menyimpan..." : "Konfirmasi Pengambilan"}
          </Button>
        </div>
      </div>
    </div>
  );
}

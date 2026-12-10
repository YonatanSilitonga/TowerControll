"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { get, post } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";

const tokenSelector = (s: { token: string | null }) => s.token;

/** Satu grup input pending, sudah terikat ke driver/ritase saat input. */
export interface GudangPendingGroup {
  id_grup: number;
  grup_ke: number;
  id_ritase: number;
  id_stop: number;
  urutan: number;
  nama_lokasi: string;
  nama_sebelum: string;
  is_start: boolean;
  jenis_ritase: string;
  ritase_ke: number;
  kode_ritase: string;
  nama_driver: string;
  plat_nomor: string;
  catatan: string;
  created_at: string;
  input_awb: number;
  input_koli: number;
  input_ecer: number;
  input_hv: number;
  diambil_awb: number;
  diambil_koli: number;
  diambil_ecer: number;
  diambil_hv: number;
  sisa_awb: number;
  sisa_koli: number;
  sisa_ecer: number;
  sisa_hv: number;
  sisa_koli_jkt: number;
  sisa_koli_seg: number;
  sisa_koli_btn: number;
  sisa_ecer_jkt: number;
  sisa_ecer_seg: number;
  sisa_ecer_btn: number;
  sisa_koli_hv_jkt: number;
  sisa_ecer_hv_jkt: number;
}

/** Satu baris riwayat serah terima. */
export interface GudangRiwayatItem {
  id: number;
  id_ritase: number;
  id_grup: number;
  grup_ke: number;
  jenis_ritase: string;
  ritase_ke: number;
  jumlah_awb: number;
  koli_jkt: number;
  koli_seg: number;
  koli_btn: number;
  ecer_jkt: number;
  ecer_seg: number;
  ecer_btn: number;
  total_koli: number;
  total_ecer: number;
  created_at: string;
  kode_ritase: string;
  nama_driver: string;
}

/** Muatan ringkas pada riwayat outgoing. */
export interface GudangRiwayatOutgoingMuatan {
  awb: number;
  koli: number;
  ecer: number;
  hv: number;
}

/** Satu kejadian konfirmasi pengambilan pada riwayat outgoing. */
export interface GudangRiwayatOutgoingKonfirmasi {
  id: number;
  waktu: string;
  jumlah_awb: number;
  koli: number;
  ecer: number;
  hv: number;
  catatan: string;
  foto_penjemputan_url: string;
}

/** Satu grup input dalam satu rit outgoing. */
export interface GudangRiwayatOutgoingGrup {
  id_input: number;
  grup_ke: number;
  nama_koor: string;
  nama_lokasi: string;
  waktu_input: string;
  input: GudangRiwayatOutgoingMuatan;
  diambil: GudangRiwayatOutgoingMuatan;
  sisa: GudangRiwayatOutgoingMuatan;
  status: string;
  konfirmasi: GudangRiwayatOutgoingKonfirmasi[];
}

/** Satu rit outgoing beserta input dan konfirmasinya. */
export interface GudangRiwayatOutgoingRit {
  id_ritase: number;
  kode_ritase: string;
  ritase_ke: number;
  jenis_ritase: string;
  status_ritase: string;
  tanggal: string;
  nama_driver: string;
  plat_nomor: string;
  koor_names: string[];
  jumlah_grup: number;
  jumlah_konfirmasi: number;
  input: GudangRiwayatOutgoingMuatan;
  diambil: GudangRiwayatOutgoingMuatan;
  sisa: GudangRiwayatOutgoingMuatan;
  status: string;
  waktu_terakhir: string;
  grup: GudangRiwayatOutgoingGrup[];
}

export interface GudangRiwayatOutgoingResponse {
  tanggal: string;
  ringkasan: {
    total_rit: number;
    belum: number;
    sebagian: number;
    lengkap: number;
    total_input_koli: number;
    total_diambil_koli: number;
    total_sisa_koli: number;
  };
  riwayat: GudangRiwayatOutgoingRit[];
}

/** Kandidat driver saat input (punya stop di Gudang Outgoing hari ini). */
export interface GudangRitaseCandidate {
  id_ritase: number;
  kode_ritase: string;
  ritase_ke: number;
  status: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  jenis_ritase: string | null;
  nama_driver: string;
  plat_nomor: string;
  id_stop: number;
  urutan: number;
  nama_lokasi: string;
  nama_sebelum: string;
  /** True jika stop ini adalah titik awal ritase; tetap valid sebagai titik muat. */
  is_start?: boolean;
}

/** Payload input muatan (mirror kapten; HV via alias bila region 0). */
export interface GudangInputPayload {
  id_ritase: number;
  id_stop: number;
  jenis_ritase: string;
  ritase_ke: number;
  catatan?: string;
  koli_jkt: number;
  koli_seg: number;
  koli_btn: number;
  ecer_jkt: number;
  ecer_seg: number;
  ecer_btn: number;
  koli_hv: number;
  ecer_hv: number;
}

/** Payload konfirmasi pengambilan untuk satu grup input. */
export interface GudangConfirmPayload {
  id_grup: number;
  diambil_koli_jkt: number;
  diambil_koli_seg: number;
  diambil_koli_btn: number;
  diambil_ecer_jkt: number;
  diambil_ecer_seg: number;
  diambil_ecer_btn: number;
  diambil_koli_hv_jkt: number;
  diambil_koli_hv_seg: number;
  diambil_koli_hv_btn: number;
  diambil_ecer_hv_jkt: number;
  diambil_ecer_hv_seg: number;
  diambil_ecer_hv_btn: number;
  catatan?: string;
}

/** Grup input pending milik gudang outgoing hari ini. */
export function useGudangPending() {
  const token = useAuthStore(tokenSelector);
  return useQuery({
    queryKey: ["gudang-pending"],
    queryFn: () => get<GudangPendingGroup[]>("/gudang-muatan/pending", { token }),
    enabled: !!token,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });
}

/** Riwayat serah terima gudang. */
export function useGudangKonfirmasi() {
  const token = useAuthStore(tokenSelector);
  return useQuery({
    queryKey: ["gudang-konfirmasi"],
    queryFn: () =>
      get<{ riwayat: GudangRiwayatItem[] }>("/gudang-muatan/konfirmasi", {
        token,
      }),
    enabled: !!token,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });
}

/** Riwayat input koor OG dan konfirmasi driver per rit outgoing. */
export function useGudangRiwayatOutgoing(tanggal: string) {
  const token = useAuthStore(tokenSelector);
  return useQuery({
    queryKey: ["gudang-riwayat-outgoing", tanggal],
    queryFn: () =>
      get<GudangRiwayatOutgoingResponse>("/gudang-muatan/riwayat-outgoing", {
        token,
        query: { tanggal },
      }),
    enabled: !!token && !!tanggal,
    staleTime: 10_000,
    refetchOnWindowFocus: false,
  });
}

/** Kandidat driver saat input hari ini. */
export function useGudangRitase() {
  const token = useAuthStore(tokenSelector);
  return useQuery({
    queryKey: ["gudang-ritase"],
    queryFn: () => get<GudangRitaseCandidate[]>("/gudang-muatan/ritase", { token }),
    enabled: !!token,
    staleTime: 15_000,
    refetchOnWindowFocus: false,
  });
}

/** Simpan input muatan gudang. */
export function useInputGudangMuatan() {
  const token = useAuthStore(tokenSelector);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: GudangInputPayload) =>
      post("/gudang-muatan/input", payload, { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gudang-pending"] });
      queryClient.invalidateQueries({ queryKey: ["gudang-konfirmasi"] });
      queryClient.invalidateQueries({ queryKey: ["tracking-map"] });
    },
  });
}

/** Konfirmasi pengambilan untuk satu grup input. */
export function useConfirmGudangPickup() {
  const token = useAuthStore(tokenSelector);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: GudangConfirmPayload) =>
      post<{
        sisa: {
          sisa_koli: number;
          sisa_ecer: number;
          sisa_hv: number;
          jumlah_awb: number;
        };
      }>("/gudang-muatan/confirm-pickup", payload, { token }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["gudang-pending"] });
      queryClient.invalidateQueries({ queryKey: ["gudang-konfirmasi"] });
      queryClient.invalidateQueries({ queryKey: ["gudang-ritase"] });
      queryClient.invalidateQueries({ queryKey: ["tracking-map"] });
    },
  });
}

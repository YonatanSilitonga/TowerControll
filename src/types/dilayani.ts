export interface DilayaniRit {
  ritase_ke: number;
  awb: number;
  total_muatan: number;
}

export interface DilayaniItem {
  id: number;
  key?: string;
  nama: string;
  kode: string;
  kota: string;
  awb: number;
  kunjungan: number;
  entries?: number;
}

export interface DilayaniPage {
  tanggal: string;
  latest_date: string;
  total_awb: number;
  rits: DilayaniRit[];
  items: DilayaniItem[];
}

export interface DilayaniDetail {
  id: number;
  key?: string;
  nama: string;
  kode: string;
  kota: string;
  tanggal: string;
  tanggal_terakhir: string;
  hari_tercatat: number;
  rata_rata_harian: number;
  total_awb_tanggal: number;
  rits: DilayaniRit[];
}

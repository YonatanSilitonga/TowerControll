export interface DropperEntry {
  id: number;
  id_seller: number;
  kode_seller: string;
  nama_seller: string;
  jenis_ritase: string;
  ritase_ke: number;
  jumlah_awb: number;
  jumlah_awb_hv: number;
  catatan: string;
  tanggal: string;
  created_at: string;
}

export interface DropperInputItem {
  id_seller: number;
  ritase_ke: number;
  jumlah_awb: number;
  jumlah_awb_hv: number;
  catatan: string;
}

export interface DropperInputPayload {
  jenis_ritase: string;
  tanggal: string;
  items: DropperInputItem[];
}

export interface DropperDilayaniRit {
  ritase_ke: number;
  awb: number;
  hv: number;
  entries: number;
}

export interface DropperDilayaniItem {
  id: number;
  kode: string;
  nama: string;
  awb: number;
  hv: number;
  entries: number;
}

export interface DropperDilayaniPage {
  tanggal: string;
  total_awb: number;
  total_hv: number;
  total_entries: number;
  rits: DropperDilayaniRit[];
  items: DropperDilayaniItem[];
}

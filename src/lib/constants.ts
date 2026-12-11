import type { UserRole } from "@/types/auth";
import type { DriverStatus, FleetStatus, TripStatus, VehicleStatus } from "@/types/armada";

/** Base URL API backend. Default: relative path (lewat Next.js rewrites proxy).
 *  Bisa dioverride via env NEXT_PUBLIC_API_URL (mis. di .env.local). */
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

/**
 * Bangun URL lengkap untuk foto manifest.
 * Backend simpan path relatif (e.g. /uploads/manifest/xxx.webp).
 * Fungsi ini prepend base host biar gambar bisa diakses dari browser.
 */
export function getFullPhotoUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const base = API_URL.replace(/\/api\/v1\/?$/, "");
  // Jika sedang dev di localhost, arahkan ke VPS produksi agar foto bukti manifest/pickup tetap bisa tampil di browser
  if (base.includes("localhost") || base.includes("127.0.0.1")) {
    return `https://api.controltowerslb.tech${url.startsWith("/") ? "" : "/"}${url}`;
  }
  return `${base}${url.startsWith("/") ? "" : "/"}${url}`;
}

/** Interval polling summary dashboard (ms). */
export const POLL_INTERVAL = Number(
  process.env.NEXT_PUBLIC_POLL_INTERVAL ?? 30000
);

/** Ambang offline (menit tanpa GPS terbaru) — disamakan di semua modul:
 *  backend (.env TRACKING_OFFLINE_MIN) & frontend. Default 3 menit biar
 *  kendaraan yang app-nya di-swipe-kill cepat kebaca OFFLINE. */
export const OFFLINE_MINUTES = 3;

/** Mode mock: preview frontend tanpa backend (data contoh). */
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Admin",
  developer: "Developer",
  tower_control: "Tower Control",
  direktur: "Direktur",
  driver: "Driver",
  koor_gudang: "Koordinator Gudang",
  driver_pickup: "Driver Pickup",
};

/** Mapping role -> modul yang boleh diakses (untuk menu & guard). */
export const ROLE_MENU: Record<UserRole, string[]> = {
  admin: [
    "armada-live-map",
  ],
  developer: [
    "dashboard", "utilisasi-muatan", "armada-live-map",
    "armada", "armada-vehicles", "armada-drivers", "armada-sellers", "armada-trips",
    "implan", "dropper", "implan-dilayani", "seller-dilayani", "dropper-dilayani", "driver-rute",
    "riwayat-pickup", "riwayat-dropper", "riwayat-outgoing", "jadwal", "manifest-foto",
    "section-armada", "section-muatan",
    "export-excel", "tindakan",
  ],
  tower_control: [
    "dashboard", "utilisasi-muatan", "armada-live-map",
    "armada", "armada-vehicles", "armada-drivers", "armada-sellers", "armada-implants", "armada-trips",
    "implan", "dropper",
    "riwayat-implan", "riwayat-pickup", "riwayat-dropper", "riwayat-outgoing", "jadwal", "manifest-foto",
    "section-armada", "section-muatan",
    "export-excel",
  ],
  direktur: [
    "dashboard", "perlu-perhatian", "armada-live-map", "driver-rute",
    "dropper", "implan-dilayani", "seller-dilayani", "dropper-dilayani",
    "riwayat-outgoing", "section-muatan",
    "efektivitas-armada",
  ],
  // koor_gudang (fadel): fokus input gudang + riwayat muatan.
  koor_gudang: [
    "dashboard", "armada-live-map", "gudang",
    "section-riwayat-muatan",
    "riwayat-outgoing", "riwayat-implan", "riwayat-pickup", "riwayat-dropper",
  ],
  driver: ["dashboard"],
  driver_pickup: ["dashboard"],
};

/** Role yang boleh masuk dashboard WEB (admin, developer, direktur, tower_control & koor_gudang). Driver = mobile. */
export const ALLOWED_WEB_ROLES: UserRole[] = ["admin", "developer", "direktur", "tower_control", "koor_gudang"];

export const DELIVERY_STATUS_LABEL: Record<string, string> = {
  in_transit: "IN TRANSIT",
  loading: "LOADING",
  weather_delay: "WEATHER DELAY",
  delivered: "DELIVERED",
};

export const VEHICLE_STATUS_LABEL: Record<VehicleStatus, string> = {
  available: "Tersedia",
  in_transit: "Dalam Perjalanan",
  maintenance: "Maintenance",
  off: "Nonaktif",
};

export const DRIVER_STATUS_LABEL: Record<DriverStatus, string> = {
  on_duty: "Bertugas",
  off: "Nonaktif",
};

export const FLEET_STATUS_LABEL: Record<FleetStatus, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
};

export const TRIP_STATUS_LABEL: Record<TripStatus, string> = {
  planned: "Direncanakan",
  in_progress: "Berjalan",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const STATUS_LABELS: Record<string, string> = {
  ...DELIVERY_STATUS_LABEL,
  ...VEHICLE_STATUS_LABEL,
  ...DRIVER_STATUS_LABEL,
  ...FLEET_STATUS_LABEL,
  ...TRIP_STATUS_LABEL,
  // status Indonesia (skema DB logistik)
  berjalan: "Berjalan",
  selesai: "Selesai",
  direncanakan: "Direncanakan",
  batal: "Batal",
  tersedia: "Tersedia",
  bertugas: "Bertugas",
  libur: "Nonaktif",
  maintenance: "Maintenance",
  istirahat: "Istirahat",
  aktif: "Aktif",

  
  nonaktif: "Nonaktif",
  loading: "Loading",
  tiba: "Tiba",
  "tidak terlaksana": "Tidak Terlaksana",
  muat: "Muat Barang",
  muat_barang: "Muat Barang",
  "Muat Barang": "Muat Barang",
  bongkar: "Bongkar Barang",
  bongkar_barang: "Bongkar Barang",
  "Bongkar Barang": "Bongkar Barang",
  "Bongkar Muat Barang": "Muat Barang",
  "Kembali ke Gudang": "Kembali ke Gudang",
  kembali_ke_gudang: "Kembali ke Gudang",
};

/** Ambil label untuk status apa pun. */
export function statusLabel(status: string | undefined | null): string {
  if (!status) return "-";
  return STATUS_LABELS[status] ?? status.replace(/_/g, " ");
}

/**
 * Cek apakah ritase sudah expired berdasarkan tanggal + jam (WIB).
 *
 * Aturan:
 *  - Tanggal akhir efektif = tanggal ritase, atau +1 hari untuk ritase
 *    lintas tengah malam (jam_mulai > jam_selesai, mis. 20:00→03:00)
 *  - Tanggal akhir < hari ini → expired
 *  - Tanggal akhir > hari ini → belum expired
 *  - Tanggal akhir = hari ini → expired jika jam_selesai sudah lewat
 *  - Tanpa tanggal → fallback cek jam saja; lintas tengah malam belum expired
 */
export function isRitaseExpired(
  jamSelesai?: string | null,
  tanggal?: string | null,
  jamMulai?: string | null,
): boolean {
  const todayWIB = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const toMinutes = (jam?: string | null): number | null => {
    if (!jam) return null;
    const parts = jam.split(":");
    if (parts.length < 2) return null;
    const jamValue = parseInt(parts[0], 10);
    const menitValue = parseInt(parts[1], 10);
    if (Number.isNaN(jamValue) || Number.isNaN(menitValue)) return null;
    return jamValue * 60 + menitValue;
  };

  const selesaiMin = toMinutes(jamSelesai);
  if (selesaiMin === null) return false;

  const mulaiMin = toMinutes(jamMulai);
  const lintasMalam = mulaiMin !== null && mulaiMin > selesaiMin;

  let endDateStr = tanggal ? tanggal.slice(0, 10) : null;
  if (endDateStr && lintasMalam) {
    const [year, month, day] = endDateStr.split("-").map(Number);
    if (!Number.isNaN(year) && !Number.isNaN(month) && !Number.isNaN(day)) {
      const nextDay = new Date(Date.UTC(year, month - 1, day + 1));
      endDateStr = nextDay.toISOString().slice(0, 10);
    }
  }

  if (endDateStr) {
    if (endDateStr < todayWIB) return true;
    if (endDateStr > todayWIB) return false;
  } else if (lintasMalam) {
    return false;
  }

  const now = new Date();
  const wibNow = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  const nowMin = wibNow.getUTCHours() * 60 + wibNow.getUTCMinutes();

  return nowMin > selesaiMin;
}

/**
 * Label untuk status ritase di panel armada (GPS mati tapi ritase sudah ada).
 *
 * Parameter tanggal (YYYY-MM-DD) sekarang wajib untuk cek expired yang benar.
 * Tanpa tanggal, hanya bisa cek berdasarkan jam (backward compat).
 *
 * Return null berarti ritase sudah expired / tidak perlu ditampilkan.
 */
export function ritaseStatusLabel(
  status?: string | null,
  jamSelesai?: string | null,
  tanggal?: string | null,
  jamMulai?: string | null,
): string | null {
  if (!status) return null;

  // Ritase sudah berjalan → selalu tampilkan, tidak ada expiry
  if (status === "berjalan") return "Sedang Berjalan";

  // Ritase selesai → tampilkan "Selesai Bertugas"
  if (status === "selesai") return "Selesai Bertugas";

  // Ritase direncanakan → cek expired dulu (tanggal + jam)
  if (status === "direncanakan") {
    if (isRitaseExpired(jamSelesai, tanggal, jamMulai)) return null; // expired → sembunyikan
    return "Siap Berangkat";
  }

  return null;
}

/** Ambil label untuk jenis stop. */
export function stopTypeLabel(jenis?: string): string {
  if (jenis === "drop_point" || jenis === "gateway") return "Gateway";
  if (!jenis) return "-";
  return jenis.charAt(0).toUpperCase() + jenis.slice(1);
}

/** GPS basi? (lebih dari OFFLINE_MINUTES tanpa update terakhir). */
export function isStale(lastUpdate?: string | null): boolean {
  if (!lastUpdate) return true;
  const t = new Date(lastUpdate).getTime();
  if (Number.isNaN(t)) return true;
  return Date.now() - t > OFFLINE_MINUTES * 60 * 1000;
}

/**
 * Status tracking yang rapi: string mentah → label dikenal, kalau gak dikenal
 * tentukan dari freshness update + kecepatan. GAK ada fallback "Aktif" yang
 * menyesatkan — segar+berhenti = "Berhenti". Kalau basi: driver masih login
 * (app cuma tidur/layar mati) = "Tidak aktif"; sudah keluar app = "Offline".
 */
export function displayTrackingStatus(
  status?: string | null,
  speed?: number | null,
  lastUpdate?: string | null,
  sessionOnline?: boolean
): string {
  const s = (status ?? "").toLowerCase();
  const known = [
    "bongkar", "muat", "keluar", "menuju", "tiba", "sampai",
    "selesai", "berjalan", "berhenti", "istirahat", "loading", "unloading",
  ].some((k) => s.includes(k));
  if (known) {
    // Known status tapi GPS stale → tampilkan "Tidak aktif" / "Offline"
    // supaya status lama gak nempel terus (ghost data fix)
    if (isStale(lastUpdate)) {
      if (sessionOnline) return "Tidak aktif";
      return "Offline";
    }
    return statusLabel(status);
  }

  // status mentah → tentukan dari freshness update + kecepatan
  if (isStale(lastUpdate)) {
    if (sessionOnline) return "Tidak aktif";
    return "Offline";
  }
  return (speed ?? 0) > 0 ? "Bergerak" : "Berhenti";
}

/** "aktif X menit lalu" — umur data terakhir, biar basi-nya keliatan. */
export function lastActiveLabel(lastUpdate?: string | null): string {
  if (!lastUpdate) return "belum ada laporan";
  const t = new Date(lastUpdate).getTime();
  if (Number.isNaN(t)) return "belum ada laporan";
  const mins = Math.floor((Date.now() - t) / 60_000);
  if (mins < 1) return "aktif baru saja";
  if (mins < 60) return `aktif ${mins} mnt lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `aktif ${hours} jam lalu`;
  return `aktif ${Math.floor(hours / 24)} hari lalu`;
}

/** Warna status pengiriman sesuai desain. */
export function deliveryStatusTone(status: string): string {
  switch (status) {
    case "in_transit":
    case "berjalan":
      return "bg-[#1e3a5f] text-white";
    case "loading":
      return "bg-amber-400 text-amber-950";
    case "weather_delay":
      return "bg-rose-500 text-white";
    case "delivered":
    case "selesai":
      return "bg-emerald-500 text-white";
    default:
      return "bg-muted text-muted-foreground";
  }
}

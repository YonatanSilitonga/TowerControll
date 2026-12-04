"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { LiveMapsLauncher } from "@/components/layout/live-maps-launcher";
import { LIVE_MAP_PATH } from "@/lib/live-map-navigation";
import { Header } from "@/components/layout/header";
import { Sidebar } from "@/components/layout/sidebar";
import { RitaseGatewayAlertBanner } from "@/components/layout/ritase-gateway-alert-banner";
import { ALLOWED_WEB_ROLES } from "@/lib/constants";
import { useAuthStore } from "@/stores/auth-store";
import { RealtimeSync } from "@/hooks/use-realtime";
import { cn } from "@/lib/utils";

/** Loader brand mini — dipakai saat boot validasi, biar gak ada teks polos. */
function BootLoader() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Image
          src="/logo-icon.png"
          alt="Tower Control"
          width={40}
          height={40}
          priority
          className="h-10 w-10 animate-pulse object-contain"
        />
        <p className="text-sm text-muted-foreground">Memuat…</p>
      </div>
    </main>
  );
}

/**
 * Flag modul-level: hanya true setelah boot pertama selesai.
 * Ini mencegah fetchMe() dipanggil ulang setiap kali layout re-mount
 * akibat navigasi antar menu — penyebab utama layar loading lambat.
 */
let bootDone = false;

/**
 * Layout dashboard — guard yang benar:
 * - Tunggu store ke-hydrate (baca localStorage) dulu, biar refresh gak salah redirect.
 * - Kalau ada token → validasi via /auth/me HANYA SEKALI per sesi browser (bukan tiap navigasi).
 * - Web khusus direktur/tower_control (driver pakai mobile).
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const hasHydrated = useAuthStore((s) => s.hasHydrated);
  const token = useAuthStore((s) => s.token);
  // Kalau boot sudah pernah selesai, langsung ready — skip loading screen
  const [ready, setReady] = useState(bootDone);

  useEffect(() => {
    // Admin harus selalu diarahkan ke portal /admin
    const currentUser = useAuthStore.getState().user;
    if (currentUser && currentUser.role === "admin" && pathname !== "/armada/live-map") {
      router.replace("/admin");
      return;
    }

    // Sudah boot sebelumnya di sesi ini → tidak perlu fetch ulang, langsung lanjut
    if (bootDone) {
      setReady(true);
      return;
    }

    let active = true;

    // Safety timeout — kalau boot stuck >10 detik, paksa clear & redirect login
    const safetyTimer = setTimeout(() => {
      if (active) {
        const st = useAuthStore.getState();
        st.clear();
        router.replace("/login");
      }
    }, 10_000);

    (async () => {
      const st = useAuthStore.getState();
      // Validasi token kalau ada (keep/clear otomatis di fetchMe)
      if (st.token) {
        try {
          await st.fetchMe();
        } catch {
          /* fetchMe sudah clear kalau gagal */
        }
      }
      clearTimeout(safetyTimer);
      if (!active) return;

      bootDone = true; // Tandai boot sudah selesai — navigasi berikutnya langsung instan
      setReady(true);

      const after = useAuthStore.getState();
      if (!after.token) {
        router.replace("/login");
        return;
      }
      // Admin harus pakai /admin, bukan dashboard biasa
      if (after.user && after.user.role === "admin") {
        router.replace("/admin");
        return;
      }
      // Role tidak diizinkan untuk web → keluar
      if (after.user && !ALLOWED_WEB_ROLES.includes(after.user.role)) {
        after.clear();
        router.replace("/login");
      }
    })();

    return () => {
      active = false;
      clearTimeout(safetyTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Tunggu store selesai hydrate & validasi boot (hanya di kunjungan pertama)
  if (!hasHydrated || !ready) {
    return <BootLoader />;
  }

  if (!token) {
    return <BootLoader />;
  }

  if (pathname.replace(/\/$/, "") === LIVE_MAP_PATH) {
    return (
      <main className="h-[100dvh] overflow-hidden relative">
        <RealtimeSync />
        <div className="pointer-events-none absolute left-3 right-3 top-14 z-[1000] sm:right-auto sm:w-[400px] lg:left-[380px] lg:top-14 lg:w-[min(480px,calc(100%-400px))]">
          <div className="pointer-events-auto">
            <RitaseGatewayAlertBanner compact />
          </div>
        </div>
        {children}
      </main>
    );
  }

  const role = useAuthStore.getState().user?.role;
  const isKoorGudang = role === "koor_gudang";
  return (
    <div className="flex min-h-screen">
      <RealtimeSync />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <RitaseGatewayAlertBanner />
        <main className={cn("flex-1 overflow-x-hidden", isKoorGudang ? "p-2 pb-20 lg:p-3 lg:pb-12" : "p-3 pb-24 sm:p-4 sm:pb-16 lg:p-5 lg:pb-12")}>
          {children}
        </main>
        <LiveMapsLauncher />
      </div>
    </div>
  );
}
"use client";

import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { UtilisasiReport } from "@/components/utilisasi/utilisasi-report";
import { useAuthStore } from "@/stores/auth-store";

export default function UtilisasiMuatanPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "tower_control" && role !== "developer") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Utilisasi Muatan"
          description="Rata-rata keterisian muatan per kendaraan."
        />
        <UnderConstruction />
      </div>
    );
  }

  return (
    <UtilisasiReport
      title="Utilisasi Muatan"
      description="Rata-rata keterisian muatan per kendaraan — harian, mingguan per kategori hari, dan bulanan."
      crumbs={[{ label: "Utilisasi Muatan" }]}
      canManageCategories
      canManageVehicleCapacity
    />
  );
}

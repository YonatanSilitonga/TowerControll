"use client";

import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { UtilisasiReport } from "@/components/utilisasi/utilisasi-report";
import { useAuthStore } from "@/stores/auth-store";

export default function EfektivitasArmadaPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "direktur") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Efektivitas Armada"
          description="Pemantauan keterisian muatan armada pada periode terpilih."
        />
        <UnderConstruction />
      </div>
    );
  }

  return (
    <UtilisasiReport
      title="Efektivitas Armada"
      description="Pemantauan keterisian muatan armada — harian per kategori hari (Peak/Normal/Low) dan detail ritase."
      crumbs={[{ label: "Efektivitas Armada" }]}
      canManageCategories={false}
      exportName="efektivitas-armada"
    />
  );
}

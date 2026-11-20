"use client";

import { DropperReport } from "@/components/dropper/dropper-report";
import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { useAuthStore } from "@/stores/auth-store";

export default function DropperDilayaniPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "direktur" && role !== "tower_control" && role !== "developer") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Muatan Dropper"
          description="Rekap AWB dan HV dropper pada periode harian."
        />
        <UnderConstruction />
      </div>
    );
  }

  return <DropperReport />;
}

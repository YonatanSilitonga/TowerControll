"use client";

import { DilayaniReport } from "@/components/dilayani/dilayani-report";
import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { useAuthStore } from "@/stores/auth-store";

export default function ImplanDilayaniPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "direktur" && role !== "tower_control" && role !== "developer") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Implan Dilayani"
          description="Rekap AWB implant yang dilayani pada rit 1–3."
        />
        <UnderConstruction />
      </div>
    );
  }

  return <DilayaniReport mode="implan" />;
}

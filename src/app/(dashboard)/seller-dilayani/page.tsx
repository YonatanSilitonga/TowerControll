"use client";

import { DilayaniReport } from "@/components/dilayani/dilayani-report";
import { PageHeader } from "@/components/layout/page-header";
import { UnderConstruction } from "@/components/under-construction";
import { useAuthStore } from "@/stores/auth-store";

export default function SellerDilayaniPage() {
  const role = useAuthStore((s) => s.user?.role);

  if (role !== "direktur" && role !== "tower_control" && role !== "developer") {
    return (
      <div className="space-y-4 pb-16">
        <PageHeader
          title="Seller Dilayani"
          description="Rekap AWB pickup seller pada periode harian."
        />
        <UnderConstruction />
      </div>
    );
  }

  return <DilayaniReport mode="seller" />;
}

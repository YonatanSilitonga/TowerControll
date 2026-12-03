import type { MasterOptions } from "@/hooks/use-admin-ritase";

export type ImplantPoint = NonNullable<MasterOptions["implant_points"]>[number];

export interface ResolvedImplantHost {
  id_implant: number;
  nama_implant: string;
  kode_implant: string;
  is_pickup_point: boolean;
  has_coordinate: boolean;
}

export function resolveImplantHost(
  implant: ImplantPoint | undefined,
  options: ImplantPoint[] = [],
): ResolvedImplantHost | null {
  if (!implant) return null;

  const hostId = implant.id_titik_implant ?? implant.id_implant;
  const host = options.find((item) => item.id_implant === hostId);
  const isSelf = hostId === implant.id_implant;

  return {
    id_implant: hostId,
    nama_implant:
      host?.nama_implant ??
      (isSelf
        ? implant.nama_implant
        : implant.nama_titik_implant ?? implant.nama_implant),
    kode_implant: host?.kode_implant ?? (isSelf ? implant.kode_implant : ""),
    is_pickup_point: isSelf,
    has_coordinate: host
      ? host.has_coordinate_titik ?? host.has_coordinate ?? false
      : implant.has_coordinate_titik ?? false,
  };
}

export function isImplantSelectable(implant: ImplantPoint): boolean {
  return implant.has_coordinate_titik ?? implant.has_coordinate ?? false;
}

export function isImplantPickupPoint(implant: ImplantPoint): boolean {
  return (
    implant.is_titik_penjemputan ??
    (implant.id_titik_implant == null ||
      implant.id_titik_implant === implant.id_implant)
  );
}

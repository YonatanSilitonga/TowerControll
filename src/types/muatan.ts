export interface MuatanRitSummary {
  ritase_ke: number;
  implan_awb: number;
  implan_hv: number;
  implan_entries: number;
  driver_pickup_awb: number;
  driver_pickup_hv: number;
  driver_pickup_entries: number;
  dropper_awb: number;
  dropper_hv: number;
  dropper_entries: number;
  outgoing_koli: number;
  outgoing_ecer: number;
  outgoing_hv: number;
  outgoing_groups: number;
  total_awb: number;
  total_hv: number;
  total_entries: number;
}

export interface MuatanSummary {
  tanggal: string;
  rits: MuatanRitSummary[];
  total_awb: number;
  total_hv: number;
  total_entries: number;
  total_outgoing_koli: number;
  total_outgoing_ecer: number;
  total_outgoing_hv: number;
  total_outgoing_groups: number;
}

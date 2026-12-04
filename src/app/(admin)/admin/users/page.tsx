"use client";

import { useState, useEffect, useRef, useCallback, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { swal } from "@/lib/swal";
import { AdminPortalDropdown } from "../_components/portal-dropdown";
import {
  Plus,
  Search,
  X,
  Loader2,
  KeyRound,
  Shield,
  CheckCircle2,
  AlertTriangle,
  UserPlus,
  LockKeyhole,
  ChevronDown,
  Check,
  Eye,
  EyeOff,
  Filter,
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  FileSpreadsheet,
  ArrowUpDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";
import { PageHeader } from "@/components/layout/page-header";
import { adminUser, UserAdmin, LinkableActor } from "@/lib/admin-api";

/* ─────────── MODAL (with scroll lock) ─────────── */
function Modal({
  open,
  onClose,
  title,
  description,
  icon,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}) {
  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = prev; };
    }
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-lg flex-col overflow-hidden bg-white shadow-2xl dark:bg-slate-900 animate-in duration-200 rounded-t-2xl sm:rounded-xl sm:border sm:border-slate-200 sm:dark:border-slate-800 slide-in-from-bottom-4 sm:zoom-in-95 max-h-[92vh] sm:max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Accent bar */}
        <div className="h-1 w-full shrink-0 bg-gradient-to-r from-[#0c1e3a] to-[#1a3a5c]" />
        {/* Drag handle mobile */}
        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            {icon && (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0c1e3a] text-white dark:bg-white/10">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-slate-900 dark:text-white">{title}</h3>
              {description && (
                <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">{description}</p>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="ml-3 shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {/* Sticky footer */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          {footer}
        </div>
      </div>
    </div>
  );
}

/* ─────────── SECTION DIVIDER ─────────── */
function SectionDivider({ label }: { label: string }) {
  return (
    <div className="-mx-5 border-y border-slate-100 bg-slate-50/80 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </span>
    </div>
  );
}

/* ─────────── FIELD WRAPPER ─────────── */
function FieldWrapper({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </label>
      {children}
      {error ? (
        <p className="flex items-center gap-1 text-[11px] font-medium text-rose-500">
          <AlertTriangle className="h-3 w-3 shrink-0" />
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-slate-400 dark:text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

/* ─────────── ROLE CONFIG ─────────── */
const ROLE_OPTIONS = [
  { value: "admin",         label: "Admin",         color: "bg-amber-500" },
  { value: "developer",     label: "Developer",     color: "bg-indigo-500" },
  { value: "direktur",      label: "Direktur",       color: "bg-purple-500" },
  { value: "tower_control", label: "Tower Control",   color: "bg-blue-500" },
  { value: "kapten",        label: "Kapten",          color: "bg-orange-500" },
  { value: "driver",        label: "Driver Reguler",  color: "bg-emerald-500" },
  { value: "driver_pickup", label: "Driver Pickup",   color: "bg-teal-500" },
  { value: "koor_gudang",   label: "Koordinator Gudang", color: "bg-cyan-600" },
];

const ROLE_COLORS: Record<string, string> = {
  admin:         "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  developer:     "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400",
  direktur:      "bg-purple-50 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400",
  tower_control: "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  kapten:        "bg-orange-50 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
  driver:        "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  driver_pickup: "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400",
  koor_gudang:   "bg-cyan-50 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-400",
};

/* ─────────── ROLE SELECT DROPDOWN ─────────── */
function RoleSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = ROLE_OPTIONS.find((o) => o.value === value);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={cn(
          "flex h-11 w-full items-center justify-between rounded-lg border bg-white px-3.5 text-sm text-slate-700 outline-none transition-all dark:bg-slate-800 dark:text-white",
          open
            ? "border-[#FEA103] ring-2 ring-[#FEA103]/20"
            : "border-slate-200 hover:border-slate-300 dark:border-slate-700"
        )}
      >
        <span className="flex items-center gap-2">
          {selected && <span className={cn("h-2 w-2 shrink-0 rounded-full", selected.color)} />}
          <span>{selected?.label ?? "Pilih Role…"}</span>
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200", open && "rotate-180")} />
      </button>

      <AdminPortalDropdown open={open} triggerRef={triggerRef} onClose={close}>
        <div className="p-1">
          {ROLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors",
                value === opt.value
                  ? "bg-[#FEA103]/10 font-semibold text-[#E09102] dark:text-[#FEA103]"
                  : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
              )}
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full", opt.color)} />
              <span className="flex-1 text-left">{opt.label}</span>
              {value === opt.value && <Check className="h-3.5 w-3.5 shrink-0 text-[#FEA103]" />}
            </button>
          ))}
        </div>
      </AdminPortalDropdown>
    </div>
  );
}

/* ─────────── ROLE FILTER DROPDOWN (TOOLBAR) ─────────── */
function RoleFilterDropdown({
  value,
  onChange,
  counts,
  total,
}: {
  value: string;
  onChange: (v: string) => void;
  counts: Record<string, number>;
  total: number;
}) {
  const [open, setOpen] = useState(false);
  const selected = ROLE_OPTIONS.find((o) => o.value === value);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="relative w-full md:w-52 shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-lg border px-3 text-xs font-semibold outline-none transition-all",
          value !== "ALL"
            ? "border-[#FEA103] bg-[#FEA103] text-white shadow-xs"
            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
          open && "border-[#FEA103] ring-2 ring-[#FEA103]/25"
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          {selected ? (
            <span className="h-2 w-2 shrink-0 rounded-full bg-white" />
          ) : (
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          )}
          <span className="truncate">
            {selected ? selected.label : "Semua Role"}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5">
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums",
              value !== "ALL"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300"
            )}
          >
            {selected ? (counts[selected.value] ?? 0) : total}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 transition-transform duration-200",
              value !== "ALL" ? "text-white/85" : "text-slate-400",
              open && "rotate-180"
            )}
          />
        </span>
      </button>

      <AdminPortalDropdown open={open} triggerRef={triggerRef} onClose={close}>
        <div className="p-1">
          <button
            type="button"
            onClick={() => { onChange("ALL"); setOpen(false); }}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs transition-colors",
              value === "ALL"
                ? "bg-[#FEA103]/10 font-bold text-[#E09102] dark:text-[#FEA103]"
                : "font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
            )}
          >
            <Filter className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="flex-1 text-left">Semua Role</span>
            <span className="font-mono text-[10px] tabular-nums text-slate-400">{total}</span>
            {value === "ALL" && <Check className="h-3.5 w-3.5 shrink-0 text-[#FEA103]" />}
          </button>

          <div className="my-1 h-px bg-slate-100 dark:bg-slate-700/60" />

          {ROLE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs transition-colors",
                value === opt.value
                  ? "bg-[#FEA103]/10 font-bold text-[#E09102] dark:text-[#FEA103]"
                  : "font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-700/60"
              )}
            >
              <span className={cn("h-2 w-2 shrink-0 rounded-full", opt.color)} />
              <span className="flex-1 text-left">{opt.label}</span>
              <span className="font-mono text-[10px] tabular-nums text-slate-400">
                {counts[opt.value] ?? 0}
              </span>
              {value === opt.value && <Check className="h-3.5 w-3.5 shrink-0 text-[#FEA103]" />}
            </button>
          ))}
        </div>
      </AdminPortalDropdown>
    </div>
  );
}

/* ─────────── PASSWORD INPUT ─────────── */
function PasswordInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder ?? "Minimal 6 karakter"}
        className="h-11 rounded-lg pr-10 text-sm"
      />
      <button
        type="button"
        onClick={() => setShow((p) => !p)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-slate-600 dark:hover:text-slate-300"
        tabIndex={-1}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}

/* ─────────── PAGE ─────────── */
export default function AdminUsersPage() {
  const [data, setData]           = useState<UserAdmin[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [search, setSearch]       = useState("");
  // Filter: "ALL" | role value | "aktif" | "nonaktif"
  const [roleFilter, setRoleFilter]     = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortKey, setSortKey] = useState<string>("username");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const handleExportExcel = () => {
    if (filtered.length === 0) {
      swal.info("Ekspor Dibatalkan", "Tidak ada data untuk diekspor");
      return;
    }
    const headersHTML = "<th>#</th><th>Username</th><th>Nama Lengkap</th><th>Role</th><th>Driver ID</th><th>Status</th>";
    const rowsHTML = filtered
      .map((row, idx) => {
        return `<tr><td>${idx + 1}</td><td>${row.username}</td><td>${row.name}</td><td>${row.role}</td><td>${row.id_driver || "-"}</td><td>${row.status}</td></tr>`;
      })
      .join("");
    const excelTemplate = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head><meta charset="utf-8"/><style>body{font-family:Arial,sans-serif;}table{border-collapse:collapse;width:100%;}th{background-color:#0c1e3a;color:#ffffff;font-weight:bold;padding:8px 12px;text-align:left;}td{border:1px solid #cbd5e1;padding:6px 10px;font-size:12px;}</style></head>
      <body><h2>Data Users & Roles — Tower Control System</h2><p>Tanggal Ekspor: ${new Date().toLocaleDateString("id-ID")}</p><table><thead><tr>${headersHTML}</tr></thead><tbody>${rowsHTML}</tbody></table></body></html>
    `;
    const blob = new Blob([excelTemplate], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Data_Users_${new Date().toISOString().slice(0, 10)}.xls`;
    link.click();
    swal.success("Ekspor Excel Berhasil", "File Data_Users.xls telah diunduh.");
  };

  const [createOpen, setCreateOpen]   = useState(false);
  const [resetOpen, setResetOpen]     = useState(false);
  const [resetTarget, setResetTarget] = useState<UserAdmin | null>(null);
  const [togglingId, setTogglingId]   = useState<number | null>(null);
  const [saving, setSaving]           = useState(false);

  // Detail Modal
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailRow, setDetailRow] = useState<UserAdmin | null>(null);

  const [form, setFormState] = useState({ username: "", password: "", role: "driver", actorId: "" });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [actors, setActors] = useState<LinkableActor[]>([]);
  const [actorsLoading, setActorsLoading] = useState(false);
  const [newPw, setNewPw] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try { setData(await adminUser.list()); } catch (e: any) { setError(e?.message || "Gagal memuat data user."); }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    if (!createOpen || !form.role) return;
    let active = true;
    setActorsLoading(true);
    setActors([]);
    adminUser.available(form.role)
      .then((list) => { if (active) setActors(list); })
      .finally(() => { if (active) setActorsLoading(false); });
    return () => { active = false; };
  }, [createOpen, form.role]);

  // ── Filtering ──
  const filtered = data.filter((row) => {
    if (roleFilter !== "ALL" && row.role !== roleFilter) return false;
    if (statusFilter === "aktif" && row.status !== "aktif") return false;
    if (statusFilter === "nonaktif" && row.status !== "nonaktif") return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return [row.username, row.name, row.role].some((v) => String(v ?? "").toLowerCase().includes(q));
  }).sort((a, b) => {
    let va = (a as any)[sortKey] ?? "";
    let vb = (b as any)[sortKey] ?? "";
    if (typeof va === "string") va = va.toLowerCase();
    if (typeof vb === "string") vb = vb.toLowerCase();
    if (va < vb) return sortDir === "asc" ? -1 : 1;
    if (va > vb) return sortDir === "asc" ? 1 : -1;
    return 0;
  });

  // ── Validate & Save ──
  const validateCreate = () => {
    const errors: Record<string, string> = {};
    if (!form.role) errors.role = "Role wajib dipilih";
    if (!form.actorId) errors.actorId = "Nama wajib dipilih";
    if (!form.username.trim()) errors.username = "Username wajib diisi";
    if (!form.password) errors.password = "Password wajib diisi";
    else if (form.password.length < 6) errors.password = "Password minimal 6 karakter";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const resetCreateForm = () => {
    setFormState({ username: "", password: "", role: "driver", actorId: "" });
    setFormErrors({});
    setActors([]);
  };

  const handleCreate = async () => {
    if (!validateCreate()) return;
    setSaving(true);
    try {
      const id = Number(form.actorId);
      const payload: Parameters<typeof adminUser.create>[0] = {
        username: form.username.trim(),
        password: form.password,
        role: form.role,
      };
      if (form.role === "kapten") payload.kapten_user_id = id;
      else if (form.role === "koor_gudang") payload.id_koor_gudang = id;
      else if (form.role === "driver" || form.role === "driver_pickup") payload.id_driver = id;
      else payload.karyawan_id = id;

      const res = await adminUser.create(payload);
      swal.success("Akun Berhasil Dibuat", `Username "${res.username}" sudah aktif.`);
      setCreateOpen(false);
      resetCreateForm();
      await refresh();
    } catch (err: any) { swal.error(err?.message || "Gagal membuat user"); }
    setSaving(false);
  };

  const handleResetPassword = async () => {
    if (!resetTarget || !newPw) return;
    if (newPw.length < 6) { swal.error("Password minimal 6 karakter"); return; }
    setSaving(true);
    try {
      await adminUser.resetPassword(resetTarget.id_user, newPw);
      swal.success(`Password ${resetTarget.username} berhasil direset`);
      setResetOpen(false); setNewPw(""); setResetTarget(null);
    } catch (err: any) { swal.error(err?.message || "Gagal reset password"); }
    setSaving(false);
  };

  const handleToggleStatus = async (row: UserAdmin) => {
    const newStatus = row.status === "aktif" ? "nonaktif" : "aktif";
    setTogglingId(row.id_user);
    try {
      await adminUser.updateStatus(row.id_user, newStatus);
      swal.success(`User ${newStatus === "aktif" ? "diaktifkan" : "dinonaktifkan"}`);
      await refresh();
    } catch (err: any) { swal.error(err?.message || "Gagal update status"); }
    setTogglingId(null);
  };

  const setField = (key: string, val: string) => {
    setFormState((p) => ({ ...p, [key]: val }));
    if (formErrors[key]) setFormErrors((p) => ({ ...p, [key]: "" }));
  };

  const hasErrors = Object.keys(formErrors).length > 0;

  const roleCounts = data.reduce<Record<string, number>>((acc, u) => {
    acc[u.role] = (acc[u.role] ?? 0) + 1;
    return acc;
  }, {});

  const statusCounts = {
    ALL: data.length,
    aktif: data.filter((u) => u.status === "aktif").length,
    nonaktif: data.filter((u) => u.status !== "aktif").length,
  };

  return (
    <>
      <PageHeader
        title={`Users & Roles (${data.length})`}
        description="Kelola akun pengguna sistem dan hak akses jabatan."
        actions={
          <div className="flex w-full items-center gap-2 sm:w-auto">
            <Button
              variant="outline"
              onClick={handleExportExcel}
              className="flex-1 sm:flex-none border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400"
            >
              <FileSpreadsheet className="mr-1.5 h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Ekspor Excel
            </Button>
            <Button
              onClick={() => {
                resetCreateForm();
                setCreateOpen(true);
              }}
              className="flex-1 sm:flex-none bg-[#FEA103] text-xs font-semibold text-white shadow-sm hover:bg-[#E09102]"
            >
              <Plus className="mr-1.5 h-4 w-4 text-white" />
              Tambah User
            </Button>
          </div>
        }
      />

      {/* ── Control Bar: 1 Baris Rapi (Search + Role Dropdown + Status Segmented + Reset) ── */}
      <div className="mb-4 flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-white p-3 shadow-2xs dark:border-slate-800 dark:bg-slate-900 md:flex-row md:items-center md:justify-between">
        {/* Search */}
        <div className="relative min-w-0 flex-1 md:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari username, nama..."
            className="h-9 pl-8 pr-8 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter Role Dropdown + Status Segmented + Reset */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <RoleFilterDropdown
            value={roleFilter}
            onChange={setRoleFilter}
            counts={roleCounts}
            total={data.length}
          />

          {/* Filter Status Segmented */}
          <div className="grid w-full grid-cols-3 items-center gap-1 rounded-lg bg-slate-100 p-1 text-xs dark:bg-slate-800 md:flex md:w-auto">
            {(
              [
                { value: "ALL", label: "Semua", count: statusCounts.ALL },
                { value: "aktif", label: "Aktif", count: statusCounts.aktif },
                { value: "nonaktif", label: "Nonaktif", count: statusCounts.nonaktif },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold transition-all",
                  statusFilter === opt.value
                    ? "bg-[#FEA103] text-white shadow-xs font-bold"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                )}
              >
                <span>{opt.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 font-mono text-[10px] tabular-nums",
                    statusFilter === opt.value
                      ? "bg-white/20 text-white"
                      : "bg-slate-200/60 text-slate-500 dark:bg-slate-700/60 dark:text-slate-400"
                  )}
                >
                  {opt.count}
                </span>
              </button>
            ))}
          </div>

          {/* Reset button */}
          {(roleFilter !== "ALL" || statusFilter !== "ALL" || search.trim() !== "") && (
            <button
              type="button"
              onClick={() => {
                setRoleFilter("ALL");
                setStatusFilter("ALL");
                setSearch("");
              }}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── Error Banner ── */}
      {error && !loading && (
        <div className="flex items-center gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 dark:border-rose-900/30 dark:bg-rose-950/20">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
          <p className="flex-1 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          <button onClick={refresh} className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-50 dark:border-rose-700 dark:bg-slate-800 dark:text-rose-400 dark:hover:bg-rose-950/30">
            <RefreshCw className="h-3 w-3" />
            Coba Lagi
          </button>
        </div>
      )}

      {/* ── Table with Max Height Scroll ── */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto max-h-[calc(100vh-250px)] min-h-[350px] overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-slate-50/95 backdrop-blur-xs border-b border-slate-200 dark:bg-slate-800/95 dark:border-slate-700">
              <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500 select-none">
                <th className="w-12 px-4 py-2.5 text-center font-bold select-none">#</th>
                <th className="px-4 py-2.5 font-bold select-none">
                  <button onClick={() => handleSort("username")} className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-white">
                    Username <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="px-4 py-2.5 font-bold select-none">
                  <button onClick={() => handleSort("name")} className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-white">
                    Nama Lengkap <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="w-44 px-4 py-2.5 font-bold select-none">
                  <button onClick={() => handleSort("role")} className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-white">
                    Role <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="w-28 px-4 py-2.5 text-right font-bold select-none">ID Master</th>
                <th className="w-24 px-4 py-2.5 font-bold select-none">
                  <button onClick={() => handleSort("status")} className="flex items-center gap-1 hover:text-slate-800 dark:hover:text-white">
                    Status <ArrowUpDown className="h-3 w-3 text-slate-400" />
                  </button>
                </th>
                <th className="w-28 px-4 py-2.5 text-right font-bold select-none">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-300" />
                    <p className="mt-2 text-xs font-medium text-slate-400">Memuat data user...</p>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center">
                    <p className="text-sm font-semibold text-slate-500">Tidak ada data user</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {roleFilter !== "ALL" || statusFilter !== "ALL"
                        ? "Tidak ada user yang cocok dengan filter aktif."
                        : "Tambahkan user baru untuk memulai."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((row, i) => (
                  <tr
                    key={row.id_user}
                    className="border-b border-slate-100 text-sm transition-colors last:border-0 hover:bg-slate-50 dark:border-slate-800/80 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-4 py-3 text-center text-xs font-medium text-slate-400 tabular-nums">{i + 1}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100">{row.username}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{row.name}</td>
                    <td className="px-4 py-3">
                      <span className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize",
                        ROLE_COLORS[row.role] ?? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      )}>
                        <Shield className="h-3 w-3" />
                        {ROLE_OPTIONS.find((o) => o.value === row.role)?.label ?? row.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-slate-500">
                      {row.id_driver
                        ? `D-${row.id_driver}`
                        : row.karyawan_id
                          ? `K-${row.karyawan_id}`
                          : row.id_koor_gudang
                            ? `G-${row.id_koor_gudang}`
                            : "—"}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={row.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => { setDetailRow(row); setDetailOpen(true); }}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          title="Lihat Detail"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleToggleStatus(row)}
                          disabled={togglingId === row.id_user}
                          className={cn(
                            "rounded-md p-1.5 transition-colors disabled:opacity-50",
                            row.status === "aktif"
                              ? "text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                              : "text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/10"
                          )}
                          title={row.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                        >
                          {togglingId === row.id_user
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : row.status === "aktif" ? <ToggleRight className="h-4 w-4" /> : <ToggleLeft className="h-4 w-4" />}
                        </button>
                        <button
                          onClick={() => { setResetTarget(row); setNewPw(""); setResetOpen(true); }}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-500/10"
                          title="Reset Password"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="border-t border-slate-100 bg-slate-50/50 px-4 py-2 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
          Menampilkan{" "}
          <span className="font-semibold text-slate-800 dark:text-white">{filtered.length}</span> dari{" "}
          <span className="font-semibold text-slate-800 dark:text-white">{data.length}</span> total user
          {(roleFilter !== "ALL" || statusFilter !== "ALL" || search) && (
            <span className="ml-1 text-[#FEA103] font-semibold">(difilter)</span>
          )}
        </div>
      </div>

      {/* ── Create User Modal ── */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah Akun User Baru"
        description="Pilih role & nama aktor · akun hanya bisa dipakai di platform sesuai role"
        icon={<UserPlus className="h-5 w-5" />}
        footer={
          <div className="space-y-3">
            {hasErrors && (
              <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 dark:border-rose-500/20 dark:bg-rose-500/10">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {Object.keys(formErrors).length} field belum terisi dengan benar
                </p>
              </div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setCreateOpen(false)} className="flex-1 font-semibold">
                Batal
              </Button>
              <Button
                onClick={handleCreate}
                disabled={saving}
                className="flex-[2] bg-[#0c1e3a] font-semibold text-white hover:bg-[#0c1e3a]/90 disabled:opacity-70"
              >
                {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Menyimpan…</> : "Tambah User"}
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-5">
          <SectionDivider label="Hak Akses" />
          <FieldWrapper label="Role Hak Akses" required error={formErrors.role} hint="Nama yang muncul di bawah mengikuti role yang dipilih">
            <RoleSelect value={form.role} onChange={(v) => { setField("role", v); setFormState((p) => ({ ...p, actorId: "" })); }} />
          </FieldWrapper>

          <SectionDivider label="Data Pengguna" />
          <FieldWrapper label="Nama Lengkap" required error={formErrors.actorId} hint="Diambil otomatis dari master role · yang sudah punya akun tidak muncul">
            <div className="relative">
              <select
                value={form.actorId}
                onChange={(e) => setField("actorId", e.target.value)}
                disabled={actorsLoading || actors.length === 0}
                className={cn(
                  "h-11 w-full appearance-none rounded-lg border bg-white px-3.5 pr-9 text-sm text-slate-700 outline-none transition-all disabled:cursor-not-allowed disabled:opacity-60 dark:bg-slate-800 dark:text-white",
                  formErrors.actorId
                    ? "border-rose-400 bg-rose-50/50 focus:border-rose-500 dark:bg-rose-500/5"
                    : "border-slate-200 hover:border-slate-300 focus:border-[#FEA103] focus:ring-2 focus:ring-[#FEA103]/20 dark:border-slate-700"
                )}
              >
                <option value="">
                  {actorsLoading
                    ? "Memuat data…"
                    : actors.length === 0
                      ? "Tidak ada data yang belum punya akun"
                      : "Pilih nama…"}
                </option>
                {actors.map((a) => (
                  <option key={a.id} value={a.id}>{a.nama}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            </div>
          </FieldWrapper>

          <SectionDivider label="Kredensial Login" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FieldWrapper label="Username" required error={formErrors.username} hint="Diketik manual oleh admin">
              <Input
                value={form.username}
                onChange={(e) => setField("username", e.target.value)}
                placeholder="Username untuk login"
                className={cn("h-11 rounded-lg text-sm", formErrors.username && "border-rose-400 bg-rose-50/50 focus:border-rose-500 dark:bg-rose-500/5")}
              />
            </FieldWrapper>
            <FieldWrapper label="Password" required error={formErrors.password} hint="Minimal 6 karakter">
              <PasswordInput value={form.password} onChange={(v) => setField("password", v)} placeholder="Minimal 6 karakter" />
            </FieldWrapper>
          </div>
        </div>
      </Modal>

      {/* ── Reset Password Modal ── */}
      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset Password"
        description={`Atur ulang password untuk ${resetTarget?.username ?? "—"}`}
        icon={<LockKeyhole className="h-5 w-5" />}
        footer={
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => setResetOpen(false)} className="flex-1 font-semibold">
              Batal
            </Button>
            <Button
              onClick={handleResetPassword}
              disabled={saving || !newPw}
              className="flex-[2] bg-[#0c1e3a] font-semibold text-white hover:bg-[#0c1e3a]/90 disabled:opacity-70"
            >
              {saving ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Menyimpan…</> : "Reset Password"}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          {/* User info card */}
          <div className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0c1e3a]/8 dark:bg-white/10">
              <Shield className="h-4 w-4 text-[#0c1e3a] dark:text-white" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-white">{resetTarget?.name}</p>
              <p className="font-mono text-[11px] text-slate-500">
                @{resetTarget?.username} ·{" "}
                <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold capitalize", ROLE_COLORS[resetTarget?.role ?? ""] ?? "bg-slate-100 text-slate-600")}>
                  {resetTarget?.role}
                </span>
              </p>
            </div>
          </div>
          <FieldWrapper label="Password Baru" required hint="Minimal 6 karakter · User harus login ulang setelah direset">
            <PasswordInput value={newPw} onChange={(v) => setNewPw(v)} placeholder="Masukkan password baru" />
          </FieldWrapper>
        </div>
      </Modal>

      {/* ── Detail Modal ── */}
      {detailRow && (
        <Modal
          open={detailOpen}
          onClose={() => setDetailOpen(false)}
          title="Detail User"
          description="Informasi lengkap akun user"
          icon={<Eye className="h-5 w-5" />}
          footer={
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setDetailOpen(false)} className="flex-1 font-semibold">
                Tutup
              </Button>
              <Button
                onClick={() => { setDetailOpen(false); handleToggleStatus(detailRow); }}
                className={cn(
                  "flex-1 font-semibold",
                  detailRow.status === "aktif"
                    ? "bg-rose-600 text-white hover:bg-rose-700"
                    : "bg-emerald-600 text-white hover:bg-emerald-700"
                )}
              >
                {detailRow.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
              </Button>
            </div>
          }
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[
              { label: "Username", value: <span className="font-mono font-bold">{detailRow.username}</span> },
              { label: "Nama", value: detailRow.name },
              {
                label: "Role",
                value: (
                  <span className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize",
                    ROLE_COLORS[detailRow.role] ?? "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  )}>
                    <Shield className="h-3 w-3" />
                    {ROLE_OPTIONS.find((o) => o.value === detailRow.role)?.label ?? detailRow.role}
                  </span>
                ),
              },
              { label: "ID Master", value: detailRow.id_driver ? `D-${detailRow.id_driver}` : detailRow.karyawan_id ? `K-${detailRow.karyawan_id}` : detailRow.id_koor_gudang ? `G-${detailRow.id_koor_gudang}` : "—" },
              {
                label: "Status",
                value: (
                  <span className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold",
                    detailRow.status === "aktif" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                  )}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", detailRow.status === "aktif" ? "bg-emerald-500" : "bg-slate-400")} />
                    {detailRow.status === "aktif" ? "Aktif" : "Nonaktif"}
                  </span>
                ),
              },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.label}</p>
                <div className="text-sm font-medium text-slate-800 dark:text-white">{item.value}</div>
              </div>
            ))}

            {/* Audit fields */}
            {detailRow.created_at && (
              <div className="col-span-full rounded-lg border border-slate-100 bg-slate-50/80 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50">
                <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Audit Log</p>
                <div className="space-y-1.5 text-xs text-slate-500">
                  <div className="flex gap-2">
                    <span className="w-16 shrink-0 font-semibold text-slate-400">Dibuat</span>
                    <span>
                      {new Date(detailRow.created_at).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}
                        {detailRow.created_by_name && ` · ${detailRow.created_by_name}`}
                    </span>
                  </div>
                  {detailRow.updated_at && (
                    <div className="flex gap-2">
                      <span className="w-16 shrink-0 font-semibold text-slate-400">Diubah</span>
                      <span>
                        {new Date(detailRow.updated_at).toLocaleString("id-ID", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })}
                          {detailRow.updated_by_name && ` · ${detailRow.updated_by_name}`}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}

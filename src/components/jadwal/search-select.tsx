"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SearchSelectOption {
  id: number;
  label: string;
  sub?: string;
  disabled?: boolean;
  hint?: string;
}

interface SearchSelectProps {
  value: number | null | undefined;
  onChange: (id: number) => void;
  options: SearchSelectOption[];
  placeholder?: string;
}

interface DropdownPosition {
  top: number;
  left: number;
  width: number;
  maxListHeight: number;
  placement: "bottom" | "top";
}

/** Dropdown lokasi dengan pencarian — dipakai di editor stop (create & edit ritase).
 *  Di mobile (< 640px) tampil sebagai bottom/center picker sheet agar tidak tertutup
 *  keyboard virtual dan selalu mudah dipilih atau ditutup. */
export function SearchSelect({
  value,
  onChange,
  options,
  placeholder = "Pilih...",
}: SearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [isMobileSheet, setIsMobileSheet] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [pos, setPos] = useState<DropdownPosition | null>(null);

  const computePos = useCallback((): DropdownPosition | null => {
    const btn = buttonRef.current;
    if (!btn) return null;
    const rect = btn.getBoundingClientRect();
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const offsetTop = window.visualViewport?.offsetTop ?? 0;

    const searchHeaderH = 38;
    const margin = 8;
    const spaceBelow = offsetTop + vh - rect.bottom - margin;
    const spaceAbove = rect.top - offsetTop - margin;
    const preferTop = spaceBelow < 180 && spaceAbove > spaceBelow;
    const available = preferTop ? spaceAbove : spaceBelow;
    const maxListHeight = Math.max(100, Math.min(220, available - searchHeaderH));

    const width = Math.min(Math.max(rect.width, 180), vw - 16);
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const top = preferTop ? Math.max(offsetTop + 8, rect.top - 4) : rect.bottom + 4;

    return {
      top,
      left,
      width,
      maxListHeight,
      placement: preferTop ? "top" : "bottom",
    };
  }, []);

  const toggleDropdown = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const mobile = typeof window !== "undefined" && window.innerWidth < 640;
    setIsMobileSheet(mobile);
    if (!mobile) {
      const nextPos = computePos();
      if (!nextPos) return;
      setPos(nextPos);
    }
    setQ("");
    setOpen(true);
  };

  // Fokus ke kotak cari hanya di desktop agar keyboard HP tidak otomatis naik
  // sebelum user memilih apakah ingin scroll atau mengetik pencarian.
  useEffect(() => {
    if (!open || isMobileSheet) return;
    if (typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, isMobileSheet]);

  // Tutup dengan tombol Escape (dan klik di luar pada mode desktop)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    if (isMobileSheet) {
      return () => document.removeEventListener("keydown", onKey);
    }
    const onDoc = (e: PointerEvent) => {
      const t = e.target as Node;
      const inside =
        (ref.current && ref.current.contains(t)) ||
        (dropdownRef.current && dropdownRef.current.contains(t));
      if (!inside) setOpen(false);
    };
    document.addEventListener("pointerdown", onDoc, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDoc, true);
    };
  }, [open, isMobileSheet]);

  // Reposisi pada mode desktop saat scroll/resize
  useEffect(() => {
    if (!open || isMobileSheet) return;
    const reposition = (e?: Event) => {
      if (e?.target && dropdownRef.current && dropdownRef.current.contains(e.target as Node)) {
        return;
      }
      const nextPos = computePos();
      if (nextPos) setPos(nextPos);
    };
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
    };
  }, [open, isMobileSheet, computePos]);

  const selected = options.find((o) => o.id === value);
  const ql = q.trim().toLowerCase();
  const filtered = ql
    ? options.filter((o) =>
        `${o.label} ${o.sub ?? ""}`.toLowerCase().includes(ql),
      )
    : options;

  return (
    <div ref={ref} className="relative min-w-0 flex-1">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleDropdown}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#0c1e3a] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 sm:px-2 sm:py-1.5"
      >
        <span className="min-w-0 text-left">
          <span className="block truncate">
            {selected ? selected.label : placeholder}
          </span>
          {selected?.disabled && selected.hint && (
            <span className="block text-[10px] font-normal text-amber-600">
              {selected.hint}
            </span>
          )}
        </span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} />
      </button>

      {open &&
        typeof document !== "undefined" &&
        (isMobileSheet
          ? createPortal(
              <div
                className="fixed inset-0 z-[9999] flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-[1px]"
                onClick={() => setOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-label={placeholder}
              >
                <div
                  ref={dropdownRef}
                  onClick={(e) => e.stopPropagation()}
                  className="flex max-h-[75dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
                >
                  {/* Header picker mobile */}
                  <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {placeholder.replace(/\.+$/, "")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Tutup pilihan"
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Pencarian mobile */}
                  <div className="shrink-0 border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        ref={inputRef}
                        type="search"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Ketik untuk mencari..."
                        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-8 text-sm text-slate-800 outline-none focus:border-[#0c1e3a] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      />
                      {q && (
                        <button
                          type="button"
                          onClick={() => setQ("")}
                          aria-label="Hapus pencarian"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-slate-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Daftar opsi scrollable */}
                  <ul className="flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-100 dark:divide-slate-800 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                    {filtered.length === 0 ? (
                      <li className="px-4 py-6 text-center text-xs text-slate-400">
                        Tidak ditemukan
                      </li>
                    ) : (
                      filtered.map((o) => {
                        const isSelected = o.id === value;
                        return (
                          <li key={o.id}>
                            <button
                              type="button"
                              disabled={o.disabled}
                              onClick={() => {
                                onChange(o.id);
                                setOpen(false);
                              }}
                              className={cn(
                                "flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm transition-colors",
                                isSelected && "bg-[#0c1e3a]/5 dark:bg-white/5",
                                o.disabled
                                  ? "cursor-not-allowed opacity-55"
                                  : "active:bg-slate-100 dark:active:bg-slate-800",
                              )}
                            >
                              <span className="min-w-0 flex-1">
                                <span
                                  className={cn(
                                    "block truncate",
                                    isSelected
                                      ? "font-bold text-[#0c1e3a] dark:text-white"
                                      : "font-medium text-slate-700 dark:text-slate-200",
                                  )}
                                >
                                  {o.label}
                                </span>
                                {o.hint && (
                                  <span
                                    className={cn(
                                      "block text-[11px]",
                                      o.disabled ? "text-amber-600" : "text-slate-400",
                                    )}
                                  >
                                    {o.hint}
                                  </span>
                                )}
                                {o.sub && !o.disabled && (
                                  <span className="block text-[11px] text-slate-400">
                                    {o.sub}
                                  </span>
                                )}
                              </span>
                              {isSelected && (
                                <Check className="h-4 w-4 shrink-0 text-[#FEA103]" />
                              )}
                            </button>
                          </li>
                        );
                      })
                    )}
                  </ul>
                </div>
              </div>,
              document.body,
            )
          : pos &&
            createPortal(
              <div
                ref={dropdownRef}
                style={{
                  position: "fixed",
                  top: pos.top,
                  left: pos.left,
                  width: pos.width,
                  transform: pos.placement === "top" ? "translateY(-100%)" : undefined,
                  zIndex: 9999,
                }}
                className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="relative border-b border-slate-100 dark:border-slate-800">
                  <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={inputRef}
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Cari..."
                    className="w-full bg-transparent py-2 pl-7 pr-2 text-xs text-slate-700 outline-none placeholder:text-slate-400 dark:text-slate-200"
                  />
                </div>
                <ul
                  style={{ maxHeight: pos.maxListHeight }}
                  className="overflow-y-auto overscroll-contain py-1"
                >
                  {filtered.length === 0 ? (
                    <li className="px-3 py-2 text-xs text-slate-400">
                      Tidak ditemukan
                    </li>
                  ) : (
                    filtered.map((o) => (
                      <li key={o.id}>
                        <button
                          type="button"
                          disabled={o.disabled}
                          onClick={() => {
                            onChange(o.id);
                            setOpen(false);
                          }}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors",
                            o.id === value && "bg-slate-50 font-semibold dark:bg-slate-800/80",
                            o.disabled
                              ? "cursor-not-allowed opacity-60"
                              : "hover:bg-slate-50 active:bg-slate-100 dark:hover:bg-slate-800",
                          )}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-slate-700 dark:text-slate-200">
                              {o.label}
                            </span>
                            {o.hint && (
                              <span
                                className={cn(
                                  "block text-[10px]",
                                  o.disabled ? "text-amber-600" : "text-slate-400",
                                )}
                              >
                                {o.hint}
                              </span>
                            )}
                          </span>
                          {o.sub && !o.disabled && (
                            <span className="shrink-0 text-[10px] text-slate-400">
                              {o.sub}
                            </span>
                          )}
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              </div>,
              document.body,
            ))}
    </div>
  );
}


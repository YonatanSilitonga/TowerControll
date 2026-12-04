"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

interface PortalMenuPos {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: "bottom" | "top";
}

/**
 * Menu dropdown via React Portal ke document.body agar tidak pernah terpotong
 * overflow modal/card dan otomatis membalik ke atas saat ruang bawah sempit (mobile).
 */
export function AdminPortalDropdown({
  open,
  triggerRef,
  onClose,
  children,
}: {
  open: boolean;
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<PortalMenuPos | null>(null);

  const computePos = useCallback((): PortalMenuPos | null => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const offsetTop = window.visualViewport?.offsetTop ?? 0;

    if (rect.bottom < offsetTop || rect.top > offsetTop + vh) return null;

    const margin = 10;
    const spaceBelow = offsetTop + vh - rect.bottom - margin;
    const spaceAbove = rect.top - offsetTop - margin;
    const preferTop = spaceBelow < 180 && spaceAbove > spaceBelow;
    const available = preferTop ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(110, Math.min(260, available));

    const width = Math.min(rect.width, vw - 16);
    const left = Math.max(8, Math.min(rect.left, vw - width - 8));
    const top = preferTop ? Math.max(offsetTop + 8, rect.top - 4) : rect.bottom + 4;

    return {
      top,
      left,
      width,
      maxHeight,
      placement: preferTop ? "top" : "bottom",
    };
  }, [triggerRef]);

  useEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    const update = (e?: Event) => {
      if (e?.target && menuRef.current && menuRef.current.contains(e.target as Node)) {
        return;
      }
      const next = computePos();
      if (!next) {
        onClose();
        return;
      }
      setPos(next);
    };
    update();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    window.visualViewport?.addEventListener("resize", update);
    window.visualViewport?.addEventListener("scroll", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("resize", update);
      window.visualViewport?.removeEventListener("scroll", update);
    };
  }, [open, computePos, onClose]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      onClose();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, triggerRef, onClose]);

  if (!open || !pos || typeof document === "undefined") return null;

  return createPortal(
    <div
      ref={menuRef}
      style={{
        position: "fixed",
        top: pos.top,
        left: pos.left,
        width: pos.width,
        maxHeight: pos.maxHeight,
        transform: pos.placement === "top" ? "translateY(-100%)" : undefined,
        zIndex: 9999,
      }}
      className="overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800"
    >
      {children}
    </div>,
    document.body
  );
}

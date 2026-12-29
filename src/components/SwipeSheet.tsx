"use client";

import { useState, useRef, useEffect, useCallback } from "react";

interface SwipeSheetProps {
  open: boolean;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export function SwipeSheet({
  open,
  onClose,
  maxWidthClass = "sm:max-w-lg",
  children,
}: SwipeSheetProps) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const dragYRef = useRef<number>(0);

  const triggerClose = useCallback(() => {
    setClosing(true);
    setDragY(520);
    dragYRef.current = 520;
    setTimeout(() => {
      setClosing(false);
      setDragY(0);
      dragYRef.current = 0;
      onClose();
    }, 210);
  }, [onClose]);

  // Lock background page scroll cleanly while sheet is open
  useEffect(() => {
    if (!open) return;

    setDragY(0);
    dragYRef.current = 0;
    setDragging(false);
    setClosing(false);

    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyTouchAction = document.body.style.touchAction;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;

    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    document.documentElement.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.touchAction = prevBodyTouchAction;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, [open]);

  // Attach non-passive touch listeners so mobile browsers don't hijack swipe-down
  useEffect(() => {
    if (!open) return;
    const el = sheetRef.current;
    if (!el) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      const isHandle = Boolean(target?.closest("[data-sheet-handle='true']"));
      // Start swipe tracking if on handle OR scrolled to the top of the sheet
      if (!isHandle && el.scrollTop > 2) {
        startYRef.current = null;
        return;
      }
      startYRef.current = e.touches[0].clientY;
      startTimeRef.current = Date.now();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (startYRef.current === null || e.touches.length !== 1) return;
      const delta = e.touches[0].clientY - startYRef.current;
      const target = e.target as HTMLElement | null;
      const isHandle = Boolean(target?.closest("[data-sheet-handle='true']"));

      if (delta > 0 && (isHandle || el.scrollTop <= 2)) {
        // Prevent browser pull-to-refresh & background scroll
        if (e.cancelable) e.preventDefault();
        setDragging(true);
        dragYRef.current = delta;
        setDragY(delta);
      } else if (delta < 0 && dragYRef.current === 0) {
        // User is scrolling down inside the modal content
        startYRef.current = null;
      }
    };

    const onTouchEnd = () => {
      if (startYRef.current === null) return;
      const moved = dragYRef.current;
      const elapsed = Math.max(1, Date.now() - startTimeRef.current);
      const velocity = moved / elapsed; // px per ms

      startYRef.current = null;
      setDragging(false);

      // Close if dragged > 75px OR quick downward flick
      if (moved > 75 || (moved > 35 && velocity > 0.45)) {
        triggerClose();
      } else {
        dragYRef.current = 0;
        setDragY(0);
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [open, triggerClose]);

  if (!open) return null;

  // Mouse drag support on top handle bar for desktop
  function handleHandlePointerDown(e: React.PointerEvent) {
    if (e.pointerType === "touch") return;
    startYRef.current = e.clientY;
    startTimeRef.current = Date.now();
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      if (startYRef.current === null) return;
      const delta = ev.clientY - startYRef.current;
      const next = delta > 0 ? delta : 0;
      dragYRef.current = next;
      setDragY(next);
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const moved = dragYRef.current;
      startYRef.current = null;
      setDragging(false);
      if (moved > 75) {
        triggerClose();
      } else {
        dragYRef.current = 0;
        setDragY(0);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const backdropOpacity = Math.max(0.15, 1 - dragY / 380);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-backdrop-in overscroll-none"
      style={{
        backgroundColor: `rgba(15, 23, 42, ${0.45 * backdropOpacity})`,
        transition: dragging ? "none" : "background-color 210ms ease",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) triggerClose();
      }}
    >
      <div
        ref={sheetRef}
        className={`w-full ${maxWidthClass} bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] overflow-y-auto overscroll-contain animate-sheet-up`}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragging
            ? "none"
            : closing
            ? "transform 210ms cubic-bezier(0.4, 0, 1, 1)"
            : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Generous Touch Drag Handle Area */}
        <div
          data-sheet-handle="true"
          onPointerDown={handleHandlePointerDown}
          className="sticky top-0 z-20 bg-white pt-3.5 pb-2.5 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none"
          title="Geser turun untuk menutup"
        >
          <span className="h-1.5 w-12 rounded-full bg-slate-300" />
        </div>
        {children}
      </div>
    </div>
  );
}

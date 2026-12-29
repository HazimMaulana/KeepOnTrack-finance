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
  const [mounted, setMounted] = useState(false);
  const [entered, setEntered] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [closing, setClosing] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement | null>(null);
  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const dragYRef = useRef<number>(0);

  const triggerClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    setDragging(false);
    setEntered(false);
    setTimeout(() => {
      setClosing(false);
      setMounted(false);
      setDragY(0);
      dragYRef.current = 0;
      onClose();
    }, 240);
  }, [closing, onClose]);

  // Mount & trigger smooth slide-up transition (without CSS animation forwards locking transform!)
  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      setDragY(0);
      dragYRef.current = 0;
      const frame = requestAnimationFrame(() => {
        requestAnimationFrame(() => setEntered(true));
      });
      return () => cancelAnimationFrame(frame);
    } else {
      setEntered(false);
      const t = setTimeout(() => setMounted(false), 240);
      return () => clearTimeout(t);
    }
  }, [open]);

  // Lock background page scroll while sheet is mounted
  useEffect(() => {
    if (!mounted) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overscrollBehavior = "none";

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
    };
  }, [mounted]);

  // Non-passive native touch listeners for 1:1 finger-tracking swipe-down
  useEffect(() => {
    if (!mounted) return;
    const sheetEl = sheetRef.current;
    if (!sheetEl) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      const isHandle = Boolean(target?.closest("[data-sheet-handle='true']"));
      const scrollTop = scrollAreaRef.current?.scrollTop ?? 0;

      if (!isHandle && scrollTop > 2) {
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
      const scrollTop = scrollAreaRef.current?.scrollTop ?? 0;

      if (delta > 0 && (isHandle || scrollTop <= 2)) {
        if (e.cancelable) e.preventDefault();
        setDragging(true);
        dragYRef.current = delta;
        setDragY(delta);
      } else if (delta < 0 && dragYRef.current === 0) {
        // User is scrolling downward inside the form content
        startYRef.current = null;
      }
    };

    const onTouchEnd = () => {
      if (startYRef.current === null) return;
      const moved = dragYRef.current;
      const elapsed = Math.max(1, Date.now() - startTimeRef.current);
      const velocity = moved / elapsed;

      startYRef.current = null;
      setDragging(false);

      // Dismiss if dragged down > 70px OR fast downward flick
      if (moved > 70 || (moved > 28 && velocity > 0.38)) {
        triggerClose();
      } else {
        dragYRef.current = 0;
        setDragY(0);
      }
    };

    sheetEl.addEventListener("touchstart", onTouchStart, { passive: true });
    sheetEl.addEventListener("touchmove", onTouchMove, { passive: false });
    sheetEl.addEventListener("touchend", onTouchEnd, { passive: true });
    sheetEl.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      sheetEl.removeEventListener("touchstart", onTouchStart);
      sheetEl.removeEventListener("touchmove", onTouchMove);
      sheetEl.removeEventListener("touchend", onTouchEnd);
      sheetEl.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [mounted, triggerClose]);

  if (!mounted) return null;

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
      if (moved > 70) {
        triggerClose();
      } else {
        dragYRef.current = 0;
        setDragY(0);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const backdropAlpha = entered
    ? Math.max(0.08, 0.45 * (1 - dragY / 420))
    : 0;

  const sheetTransform = !entered
    ? "translate3d(0, 100%, 0)"
    : dragY > 0
    ? `translate3d(0, ${dragY}px, 0)`
    : "translate3d(0, 0, 0)";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 overscroll-none"
      style={{
        backgroundColor: `rgba(15, 23, 42, ${backdropAlpha})`,
        transition: dragging ? "none" : "background-color 240ms ease",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) triggerClose();
      }}
    >
      <div
        ref={sheetRef}
        className={`w-full ${maxWidthClass} bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden`}
        style={{
          transform: sheetTransform,
          transition: dragging
            ? "none"
            : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: "transform",
        }}
      >
        {/* Dedicated Drag Handle Bar (always swipeable) */}
        <div
          data-sheet-handle="true"
          onPointerDown={handleHandlePointerDown}
          className="shrink-0 bg-white pt-3.5 pb-2.5 flex flex-col items-center justify-center cursor-grab active:cursor-grabbing touch-none select-none"
          title="Geser turun untuk menutup"
        >
          <span className="h-1.5 w-12 rounded-full bg-slate-300" />
        </div>

        {/* Scrollable Content Area */}
        <div
          ref={scrollAreaRef}
          className="flex-1 overflow-y-auto overscroll-contain"
        >
          {children}
        </div>
      </div>
    </div>
  );
}

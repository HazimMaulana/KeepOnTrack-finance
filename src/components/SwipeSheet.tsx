"use client";

import { useState, useRef, useEffect } from "react";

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

  const startYRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      setDragY(0);
      setDragging(false);
      setClosing(false);
    }
  }, [open]);

  if (!open) return null;

  function triggerClose() {
    setClosing(true);
    setDragY(420);
    setTimeout(() => {
      setClosing(false);
      setDragY(0);
      onClose();
    }, 220);
  }

  function handleTouchStart(e: React.TouchEvent) {
    const scrollTop = scrollRef.current?.scrollTop ?? 0;
    // Allow swipe down when scrolled to top or dragging from handle area
    if (scrollTop > 4) return;
    startYRef.current = e.touches[0].clientY;
    setDragging(true);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (startYRef.current === null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) {
      setDragY(delta);
    } else {
      setDragY(0);
    }
  }

  function handleTouchEnd() {
    if (startYRef.current === null) return;
    startYRef.current = null;
    setDragging(false);
    if (dragY > 95) {
      triggerClose();
    } else {
      setDragY(0);
    }
  }

  // Also support mouse drag on the top handle bar for desktop testing
  function handleHandlePointerDown(e: React.PointerEvent) {
    if (e.pointerType === "touch") return;
    startYRef.current = e.clientY;
    setDragging(true);

    const onMove = (ev: PointerEvent) => {
      if (startYRef.current === null) return;
      const delta = ev.clientY - startYRef.current;
      setDragY(delta > 0 ? delta : 0);
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const delta = startYRef.current !== null ? ev.clientY - startYRef.current : 0;
      startYRef.current = null;
      setDragging(false);
      if (delta > 95) {
        triggerClose();
      } else {
        setDragY(0);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  const backdropOpacity = Math.max(0.15, 1 - dragY / 380);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-backdrop-in"
      style={{
        backgroundColor: `rgba(15, 23, 42, ${0.42 * backdropOpacity})`,
        transition: dragging ? "none" : "background-color 220ms ease",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) triggerClose();
      }}
    >
      <div
        ref={scrollRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`w-full ${maxWidthClass} bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl max-h-[92vh] overflow-y-auto animate-sheet-up`}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragging
            ? "none"
            : closing
            ? "transform 220ms cubic-bezier(0.4, 0, 1, 1)"
            : "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {/* Drag Handle Bar */}
        <div
          onPointerDown={handleHandlePointerDown}
          className="sticky top-0 z-20 bg-white pt-3 pb-1 flex justify-center cursor-grab active:cursor-grabbing touch-none"
          title="Geser turun untuk menutup"
        >
          <span className="h-1.5 w-11 rounded-full bg-slate-300/90" />
        </div>
        {children}
      </div>
    </div>
  );
}

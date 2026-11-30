"use client";
// beui.dev/components/motion/dock

import { motion, useReducedMotion } from "motion/react";
import {
  createContext,
  useContext,
  useMemo,
  useId,
  useRef,
  useState,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "@/lib/utils";

type DockContextValue = {
  size?: number;
  pillLayoutId: string;
  isPressing: boolean;
};

const DockContext = createContext<DockContextValue | null>(null);

export interface DockProps {
  children: ReactNode;
  className?: string;
  /** Fixed square size of each item in px. Omit for fluid iOS tab-bar pill items. */
  size?: number;
  /** Called while the user scrubs across items horizontally. */
  onScrubIndexChange?: (index: number | null) => void;
  /** Called when the user releases after scrubbing onto an item. */
  onScrubCommit?: (index: number) => void;
  role?: string;
  "aria-label"?: string;
}

export function Dock({
  children,
  className,
  size,
  onScrubIndexChange,
  onScrubCommit,
  role,
  "aria-label": ariaLabel,
}: DockProps) {
  const pillLayoutId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPressing, setIsPressing] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    hasDragged: boolean;
    lastIndex: number | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    hasDragged: false,
    lastIndex: null,
  });

  const getIndexFromClientX = (clientX: number): number | null => {
    const container = containerRef.current;
    if (!container) return null;
    const items = container.querySelectorAll<HTMLElement>("[data-dock-item]");
    if (items.length === 0) return null;

    for (let i = 0; i < items.length; i++) {
      const rect = items[i].getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right) {
        return i;
      }
    }

    const firstRect = items[0].getBoundingClientRect();
    if (clientX < firstRect.left) return 0;
    return items.length - 1;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    setIsPressing(true);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      hasDragged: false,
      lastIndex: getIndexFromClientX(e.clientX),
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    if (!state.hasDragged && Math.abs(e.clientX - state.startX) > 10) {
      state.hasDragged = true;
      containerRef.current?.setPointerCapture?.(e.pointerId);
    }

    if (state.hasDragged) {
      const idx = getIndexFromClientX(e.clientX);
      if (idx !== null && idx !== state.lastIndex) {
        state.lastIndex = idx;
        onScrubIndexChange?.(idx);
      }
    }
  };

  const finishPointer = (e: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const didDrag = state.hasDragged;
    const finalIndex = state.lastIndex;

    state.active = false;
    state.pointerId = null;
    state.hasDragged = false;
    state.lastIndex = null;
    setIsPressing(false);

    if (didDrag) {
      if (containerRef.current?.hasPointerCapture?.(e.pointerId)) {
        containerRef.current.releasePointerCapture(e.pointerId);
      }
      onScrubIndexChange?.(null);
      if (commit && finalIndex !== null) {
        onScrubCommit?.(finalIndex);
      }
    }
  };

  const ctx = useMemo<DockContextValue>(
    () => ({ size, pillLayoutId, isPressing }),
    [size, pillLayoutId, isPressing],
  );

  return (
    <DockContext.Provider value={ctx}>
      <motion.div
        layoutRoot
        ref={containerRef}
        role={role}
        aria-label={ariaLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishPointer(e, true)}
        onPointerCancel={(e) => finishPointer(e, false)}
        className={cn(
          "relative inline-flex items-center rounded-full border border-border bg-card shadow-lg select-none touch-none",
          size ? "h-auto gap-1.5 p-1.5" : "h-[62px] gap-1 p-1",
          className,
        )}
      >
        {children}
      </motion.div>
    </DockContext.Provider>
  );
}

export interface DockItemProps {
  children: ReactNode;
  className?: string;
  /** When set, the item renders as a <button>. Omit when children carry their own link or button. */
  onClick?: () => void;
  active?: boolean;
  role?: string;
  "aria-label"?: string;
  "aria-selected"?: boolean;
}

export function DockItem({
  children,
  className,
  onClick,
  active,
  role,
  "aria-selected": ariaSelected,
  ...rest
}: DockItemProps) {
  const dock = useContext(DockContext);
  const reduce = useReducedMotion();
  const size = dock?.size;
  const pillLayoutId = dock?.pillLayoutId ?? "dock-pill";
  const isPressing = dock?.isPressing ?? false;

  const pill = active ? (
    <motion.span
      layoutId={pillLayoutId}
      animate={
        reduce
          ? undefined
          : {
              scale: isPressing ? 1.045 : 1,
            }
      }
      transition={
        reduce
          ? { duration: 0 }
          : {
              layout: { type: "spring", stiffness: 380, damping: 30, mass: 0.78 },
              scale: { type: "spring", stiffness: 480, damping: 28 },
            }
      }
      className={cn(
        "pointer-events-none absolute inset-0 z-0 rounded-full transition-colors duration-150",
        isPressing
          ? "bg-black/10 dark:bg-white/15"
          : "bg-black/5 dark:bg-white/10",
      )}
    />
  ) : null;

  const sharedStyle = size ? { width: size, height: size } : undefined;
  const sharedClass = cn(
    "relative z-10 flex items-center justify-center rounded-full transition-colors duration-200",
    size ? "shrink-0" : "h-full flex-1 min-w-0",
    active
      ? "text-foreground"
      : "text-muted-foreground hover:text-foreground hover:bg-foreground/[0.05]",
    className,
  );

  if (onClick) {
    return (
      <motion.button
        type="button"
        data-dock-item
        role={role}
        aria-selected={ariaSelected}
        aria-pressed={role === "tab" ? undefined : active}
        aria-label={rest["aria-label"]}
        onClick={onClick}
        whileTap={reduce ? undefined : { scale: 0.92 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        style={sharedStyle}
        className={cn(
          sharedClass,
          "cursor-pointer border-0 bg-transparent p-0 outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        )}
      >
        {pill}
        <span className="relative z-10 flex h-full w-full items-center justify-center">
          {children}
        </span>
      </motion.button>
    );
  }

  return (
    <div data-dock-item style={sharedStyle} className={sharedClass}>
      {pill}
      <span className="relative z-10 flex h-full w-full items-center justify-center">
        {children}
      </span>
    </div>
  );
}

export function DockSeparator({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("mx-1 h-6 w-px self-center bg-border", className)}
    />
  );
}

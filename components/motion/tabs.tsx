"use client";

import { motion, useReducedMotion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useId,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { EASE_OUT } from "@/lib/ease";
import { cn } from "@/lib/utils";

type Variant = "pill" | "underline" | "segment";

type Ctx = {
  value: string;
  setValue: (v: string) => void;
  layoutId: string;
  variant: Variant;
  scrubValue: string | null;
  setScrubValue: (v: string | null) => void;
  isPressing: boolean;
  setIsPressing: (p: boolean) => void;
};

const TabsCtx = createContext<Ctx | null>(null);

function useTabs() {
  const ctx = useContext(TabsCtx);
  if (!ctx) throw new Error("Tabs.* must be used inside <Tabs>");
  return ctx;
}

const INDICATOR_LAYOUT_SPRING = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 0.78,
} as const;

const INDICATOR_SCALE_SPRING = {
  type: "spring",
  stiffness: 480,
  damping: 28,
} as const;

export function Tabs({
  defaultValue,
  value,
  onValueChange,
  variant = "pill",
  children,
  className,
  id,
}: {
  defaultValue?: string;
  value?: string;
  onValueChange?: (v: string) => void;
  variant?: Variant;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const [internal, setInternal] = useState(defaultValue ?? "");
  const [scrubValue, setScrubValue] = useState<string | null>(null);
  const [isPressing, setIsPressing] = useState(false);
  const reactId = useId();
  const layoutId = id ?? reactId;
  const controlled = value !== undefined;
  const current = controlled ? value : internal;
  const setValue = useCallback(
    (v: string) => {
      if (!controlled) setInternal(v);
      onValueChange?.(v);
    },
    [controlled, onValueChange],
  );
  const contextValue = useMemo(
    () => ({
      value: current,
      setValue,
      layoutId,
      variant,
      scrubValue,
      setScrubValue,
      isPressing,
      setIsPressing,
    }),
    [current, layoutId, setValue, variant, scrubValue, isPressing],
  );
  return (
    <TabsCtx.Provider value={contextValue}>
      {/* layoutRoot: the indicator's layoutId measures in page coordinates, so
          inside fixed/scrolled containers it would replay scroll offsets as
          movement. The pill only ever travels within the list, so scoping
          projection to the Tabs wrapper is always correct. */}
      <motion.div layoutRoot className={className}>
        {children}
      </motion.div>
    </TabsCtx.Provider>
  );
}

const listClasses: Record<Variant, string> = {
  pill: "inline-flex items-center gap-1 rounded-full bg-card p-1 select-none touch-none",
  underline: "inline-flex items-center gap-1 border-b border-border",
  segment: "inline-flex items-center gap-0 rounded-lg bg-card p-0.5 select-none touch-none",
};

export function TabsList({ children, className }: { children: ReactNode; className?: string }) {
  const { variant, setValue, setScrubValue, setIsPressing } = useTabs();
  const listRef = useRef<HTMLDivElement>(null);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    hasDragged: boolean;
    lastValue: string | null;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    hasDragged: false,
    lastValue: null,
  });

  const getValueFromClientX = (clientX: number): string | null => {
    const container = listRef.current;
    if (!container) return null;
    const items = container.querySelectorAll<HTMLElement>("[data-tab-value]");
    if (items.length === 0) return null;

    for (let i = 0; i < items.length; i++) {
      const rect = items[i].getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right) {
        return items[i].dataset.tabValue ?? null;
      }
    }

    const firstRect = items[0].getBoundingClientRect();
    if (clientX < firstRect.left) return items[0].dataset.tabValue ?? null;
    return items[items.length - 1].dataset.tabValue ?? null;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (variant === "underline") return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    setIsPressing(true);
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      hasDragged: false,
      lastValue: getValueFromClientX(e.clientX),
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    if (!state.hasDragged && Math.abs(e.clientX - state.startX) > 10) {
      state.hasDragged = true;
      listRef.current?.setPointerCapture?.(e.pointerId);
    }

    if (state.hasDragged) {
      const nextVal = getValueFromClientX(e.clientX);
      if (nextVal !== null && nextVal !== state.lastValue) {
        state.lastValue = nextVal;
        setScrubValue(nextVal);
      }
    }
  };

  const finishPointer = (e: ReactPointerEvent<HTMLDivElement>, commit: boolean) => {
    const state = dragStateRef.current;
    if (!state.active || state.pointerId !== e.pointerId) return;

    const didDrag = state.hasDragged;
    const finalValue = state.lastValue;

    state.active = false;
    state.pointerId = null;
    state.hasDragged = false;
    state.lastValue = null;
    setIsPressing(false);

    if (didDrag) {
      if (listRef.current?.hasPointerCapture?.(e.pointerId)) {
        listRef.current.releasePointerCapture(e.pointerId);
      }
      setScrubValue(null);
      if (commit && finalValue !== null) {
        setValue(finalValue);
      }
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={(e) => finishPointer(e, true)}
      onPointerCancel={(e) => finishPointer(e, false)}
      className={cn(listClasses[variant], className)}
    >
      {children}
    </div>
  );
}

export function TabsTrigger({
  value,
  children,
  className,
  indicatorClassName,
  buttonClassName,
  "aria-label": ariaLabel,
}: {
  value: string;
  children: ReactNode;
  className?: string;
  indicatorClassName?: string;
  buttonClassName?: string;
  "aria-label"?: string;
}) {
  const { value: current, setValue, layoutId, variant, scrubValue, isPressing } = useTabs();
  const reduce = useReducedMotion();
  const active = current === value;
  const visualActive = scrubValue !== null ? scrubValue === value : active;

  if (variant === "underline") {
    return (
      <button
        type="button"
        role="tab"
        aria-label={ariaLabel}
        aria-selected={active}
        onClick={() => setValue(value)}
        className={cn(
          "relative isolate px-3 pb-2.5 pt-1 -mb-px text-sm font-medium transition-colors min-h-[44px] inline-flex items-center",
          active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          className,
          buttonClassName,
        )}
      >
        {children}
        {active ? (
          <motion.span
            layoutId={layoutId}
            transition={reduce ? { duration: 0 } : INDICATOR_LAYOUT_SPRING}
            className={cn(
              "absolute -bottom-px left-0 right-0 h-px bg-primary",
              indicatorClassName,
            )}
          />
        ) : null}
      </button>
    );
  }

  const radius = variant === "pill" ? "rounded-full" : "rounded-md";

  return (
    <div data-tab-value={value} className={cn("relative", className)}>
      {visualActive ? (
        <motion.span
          layoutId={layoutId}
          animate={reduce ? undefined : { scale: isPressing ? 1.045 : 1 }}
          transition={
            reduce
              ? { duration: 0 }
              : {
                  layout: INDICATOR_LAYOUT_SPRING,
                  scale: INDICATOR_SCALE_SPRING,
                }
          }
          style={{ borderRadius: variant === "pill" ? 9999 : 8 }}
          className={cn(
            "pointer-events-none absolute inset-0 transition-colors duration-150",
            isPressing
              ? "bg-black/10 dark:bg-white/15"
              : "bg-black/5 dark:bg-white/10",
            radius,
            !isPressing && indicatorClassName,
          )}
        />
      ) : null}
      <motion.button
        type="button"
        role="tab"
        aria-label={ariaLabel}
        aria-selected={active}
        onClick={() => setValue(value)}
        whileTap={reduce ? undefined : { scale: 0.92 }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        className={cn(
          "relative w-full h-full z-10 inline-flex items-center justify-center whitespace-nowrap bg-transparent px-3.5 py-1.5 text-sm font-medium outline-none cursor-pointer",
          "transition-colors",
          visualActive
            ? "text-foreground"
            : "text-muted-foreground hover:text-foreground",
          radius,
          buttonClassName,
        )}
      >
        {children}
      </motion.button>
    </div>
  );
}

export function TabsContent({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
  const { value: current } = useTabs();
  const reduce = useReducedMotion();
  const active = current === value;
  // Inactive panels stay mounted but hidden, so their content (e.g. source
  // code) is present in the server-rendered HTML for crawlers and assistive
  // tech, instead of being dropped from the DOM.
  if (!active) {
    return (
      <div hidden className={className}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      key={value}
      initial={{ opacity: 0, y: reduce ? 0 : 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className={cn("mt-4", className)}
    >
      {children}
    </motion.div>
  );
}

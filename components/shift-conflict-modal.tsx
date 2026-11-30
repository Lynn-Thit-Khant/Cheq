'use client'

import { useState, useEffect } from "react"
import { AlertCircle, Check } from "lucide-react"
import {
  CenterMorphModal,
  CenterMorphModalContent,
} from "@/components/motion/center-morph-modal"
import { Button } from "@/components/motion/button/base"
import { SettingsCard } from "@/components/settings-card"
import type { Shift, ShiftFormValues } from "@/lib/schemas/shift-form-schema"
import type { ShiftConflictType } from "@/lib/shift-conflict-utils"
import { formatDisplayTime, calculateShiftIncome, formatCurrency } from "@/lib/time-utils"

interface ShiftConflictModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conflictType: ShiftConflictType | null
  conflictingShift: Shift | null
  conflictingShifts?: Shift[]
  pendingShift: ShiftFormValues | null
  clusterShifts?: ShiftFormValues[]
  clusterBatchIndices?: number[]
  isIntraBatch?: boolean
  timeFormat?: "12h" | "24h"
  defaultHourlyRate?: number
  defaultBreakDuration?: number
  isSaving?: boolean
  onPrimaryAction: (selectedIndex?: number) => void | Promise<void>
  onSecondaryAction: () => void | Promise<void>
}

export function ShiftConflictModal({
  open,
  onOpenChange,
  conflictType,
  conflictingShift,
  conflictingShifts = [],
  pendingShift,
  clusterShifts,
  clusterBatchIndices = [],
  isIntraBatch = false,
  timeFormat = "12h",
  defaultHourlyRate = 0,
  defaultBreakDuration = 0,
  isSaving = false,
  onPrimaryAction,
  onSecondaryAction,
}: ShiftConflictModalProps) {
  const [activeAction, setActiveAction] = useState<"primary" | "secondary" | null>(null)

  // Build the list of shifts to display in the single card
  let displayList: Shift[] = []

  if (clusterShifts && clusterShifts.length > 0) {
    displayList = clusterShifts.map((s, i) => ({
      id: `cluster-${clusterBatchIndices[i] ?? i}`,
      user_id: "",
      workplace_name: s.workplace_name || "",
      shift_date: s.shift_date || "",
      start_time: s.start_time || "",
      end_time: s.end_time || "",
      hourly_rate: s.hourly_rate ?? defaultHourlyRate,
      break_duration: s.break_duration ?? defaultBreakDuration,
      created_at: "",
      updated_at: "",
    }))
  } else if (conflictingShift && pendingShift) {
    const existingList = conflictingShifts.length > 0 ? conflictingShifts : [conflictingShift]
    const incomingAsShift: Shift = {
      id: "incoming-pending",
      user_id: "",
      workplace_name: pendingShift.workplace_name || "",
      shift_date: pendingShift.shift_date || "",
      start_time: pendingShift.start_time || "",
      end_time: pendingShift.end_time || "",
      hourly_rate: pendingShift.hourly_rate ?? defaultHourlyRate,
      break_duration: pendingShift.break_duration ?? defaultBreakDuration,
      created_at: "",
      updated_at: "",
    }
    displayList = [...existingList, incomingAsShift]
  }

  // Selected shift index (default to the last / newest shift in the list)
  const [selectedShiftIndex, setSelectedShiftIndex] = useState<number>(() =>
    displayList.length > 0 ? displayList.length - 1 : 0
  )

  useEffect(() => {
    if (open) {
      setSelectedShiftIndex(displayList.length > 0 ? displayList.length - 1 : 0)
    }
    if (!open || !isSaving) {
      setActiveAction(null)
    }
  }, [open, isSaving, displayList.length])

  if (!open || displayList.length === 0 || !conflictType) return null

  const handlePrimaryClick = async () => {
    setActiveAction("primary")
    await onPrimaryAction(selectedShiftIndex)
  }

  const handleSecondaryClick = async () => {
    setActiveAction("secondary")
    await onSecondaryAction()
  }

  const isMultiShift = displayList.length > 2
  const firstShift = displayList[0]
  const startDisplay = firstShift ? formatDisplayTime(firstShift.start_time, timeFormat) : ""
  const endDisplay = firstShift ? formatDisplayTime(firstShift.end_time, timeFormat) : ""

  // Configure copy and labels according to conflict type, cluster count, and intra-batch status
  let title = "Duplicate Shift Detected"
  let subtitle = isIntraBatch
    ? "Duplicate entries found in your pasted text for this day."
    : "This shift overlaps with a shift already saved in your calendar."
  let primaryLabel = isMultiShift ? "Keep Selected" : "Replace"
  let primaryLoadingLabel = isMultiShift ? "Saving" : "Replacing"
  let secondaryLabel = "Edit"

  if (isMultiShift) {
    title = "Multiple Shifts Overlap"
    subtitle = isIntraBatch
      ? `${displayList.length} overlapping shifts found on this date in your pasted text.`
      : "This shift overlaps with multiple shifts in your schedule."
  } else if (conflictType === "intra_batch_clone") {
    title = "Duplicate Shift Detected"
    subtitle = isIntraBatch
      ? "Duplicate entries found in your pasted text for this day."
      : "An identical shift is already in your schedule."
  } else if (conflictType === "pay_break_update") {
    title = "Shift Already Exists"
    subtitle = isIntraBatch
      ? "Matching hours with different pay rates found in your pasted text."
      : "A shift for these hours already exists with a different rate or break."
  } else if (conflictType === "double_booking") {
    title = "Time Slot Already Taken"
    subtitle = isIntraBatch
      ? "Conflicting workplaces scheduled for the same time slot in your pasted text."
      : firstShift
      ? `You already have a shift at ${firstShift.workplace_name} for these hours.`
      : "You already have a shift for these hours."
  } else if (conflictType === "time_overlap") {
    title = "Time Overlap Detected"
    subtitle = isIntraBatch
      ? "Overlapping shifts found on this date in your pasted text."
      : firstShift
      ? `This shift overlaps with your ${firstShift.workplace_name} shift (${startDisplay} – ${endDisplay}).`
      : "This shift overlaps with a shift already saved in your calendar."
  } else if (conflictType === "multi_overlap") {
    title = "Multiple Shifts Overlap"
    subtitle = isIntraBatch
      ? "Overlapping shifts found on this date in your pasted text."
      : "This shift overlaps with multiple shifts in your schedule."
  }

  return (
    <CenterMorphModal open={open} onOpenChange={onOpenChange}>
      <CenterMorphModalContent
        ariaLabel={title}
        dismissible={true}
        className="w-full max-w-sm bg-card p-6 border-border/50"
      >
        <div className="flex flex-col gap-5">
          {/* Top Centered Monochrome Alert Badge */}
          <div className="flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-black/10 dark:bg-white/10 text-foreground border border-border/60 shadow-sm">
              <AlertCircle className="size-6 text-foreground" />
            </div>

            {/* Title and Subtitle */}
            <div className="flex flex-col gap-1 text-center max-w-xs mx-auto">
              <h2 className="text-base font-semibold leading-normal text-foreground">
                {title}
              </h2>
              <p className="text-[13px] text-muted-foreground leading-relaxed text-balance">
                {subtitle}
              </p>
            </div>
          </div>

          {/* Conflicting Shift List (Single SettingsCard with Row Separators) */}
          <SettingsCard className="p-0 overflow-hidden">
            {displayList.map((shift, idx) => {
              let weekday = "DAY"
              let dayNumber = "1"
              if (shift.shift_date) {
                const [y, m, d] = shift.shift_date.split("-").map(Number)
                const dateObj = new Date(y, m - 1, d)
                if (!isNaN(dateObj.getTime())) {
                  weekday = dateObj.toLocaleDateString("en-US", { weekday: "short" }).toUpperCase()
                  dayNumber = String(dateObj.getDate())
                }
              }

              const sDisplay = formatDisplayTime(shift.start_time, timeFormat)
              const eDisplay = formatDisplayTime(shift.end_time, timeFormat)
              const income = calculateShiftIncome(
                shift.start_time,
                shift.end_time,
                shift.hourly_rate ?? defaultHourlyRate,
                shift.break_duration ?? defaultBreakDuration
              )
              const isSelected = idx === selectedShiftIndex

              return (
                <div key={`${shift.id || idx}-${shift.shift_date}-${shift.start_time}-${idx}`}>
                  {idx > 0 && <div className="h-[1px] bg-border/60 mx-4" />}
                  <button
                    type="button"
                    onClick={() => setSelectedShiftIndex(idx)}
                    className="flex h-[72px] w-full items-center justify-between px-4 sm:px-5 gap-3 select-none text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 active:bg-black/10 dark:active:bg-white/10 cursor-pointer"
                  >
                    {/* Left: Date Circle Badge + Workplace Name & Time */}
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-full bg-card/90 backdrop-blur-xl border border-border/60 text-center select-none shadow-sm">
                        <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase leading-none">
                          {weekday}
                        </span>
                        <span className="text-[15px] font-bold text-foreground leading-none mt-0.5">
                          {dayNumber}
                        </span>
                      </div>

                      <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[15px] font-medium text-foreground truncate">
                            {shift.workplace_name}
                          </span>
                          {isIntraBatch && (
                            <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full bg-muted/80 border border-border/60 text-[11px] font-medium text-muted-foreground shrink-0 leading-none">
                              {`Shift ${idx + 1}`}
                            </span>
                          )}
                        </div>
                        <span className="text-[13px] text-muted-foreground truncate">
                          {sDisplay} – {eDisplay}
                        </span>
                      </div>
                    </div>

                    {/* Right: Income Amount & Radio/Check Selector */}
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[15px] font-semibold text-foreground">
                        {formatCurrency(income)}
                      </span>
                      <div
                        className={[
                          "flex size-5 shrink-0 items-center justify-center rounded-full transition-colors",
                          isSelected
                            ? "bg-foreground text-background"
                            : "border-2 border-border/70 bg-transparent",
                        ].join(" ")}
                      >
                        {isSelected && <Check className="size-3 stroke-[3]" />}
                      </div>
                    </div>
                  </button>
                </div>
              )
            })}
          </SettingsCard>

          {/* Action Buttons (Full-Width 50/50 Side-by-Side) */}
          <div className="grid grid-cols-2 gap-3 pt-2 w-full">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={handleSecondaryClick}
              className="h-11 rounded-full text-sm font-medium w-full border-border/60 cursor-pointer"
            >
              {secondaryLabel}
            </Button>

            <Button
              type="button"
              isLoading={isSaving && activeAction === "primary"}
              disabled={isSaving}
              onClick={handlePrimaryClick}
              className="h-11 rounded-full text-sm font-medium w-full cursor-pointer"
            >
              {isSaving && activeAction === "primary" ? primaryLoadingLabel : primaryLabel}
            </Button>
          </div>
        </div>
      </CenterMorphModalContent>
    </CenterMorphModal>
  )
}


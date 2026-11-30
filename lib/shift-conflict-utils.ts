import type { Shift, ShiftFormValues } from "@/lib/schemas/shift-form-schema"

export type ShiftConflictType =
  | "exact_duplicate"
  | "pay_break_update"
  | "double_booking"
  | "time_overlap"
  | "intra_batch_clone"
  | "multi_overlap"

export interface ShiftConflictResult {
  hasConflict: boolean
  conflictType: ShiftConflictType | null
  conflictingShift: Shift | null
  conflictingShifts: Shift[]
  isIntraBatch: boolean
}

/**
 * Converts a time string "HH:mm" or "HH:mm:ss" to total minutes from midnight.
 */
export function parseTimeToMinutes(t: string): number {
  if (!t) return 0
  const parts = t.split(":")
  const hours = Number(parts[0]) || 0
  const minutes = Number(parts[1]) || 0
  return hours * 60 + minutes
}

/**
 * Converts shift_date ("YYYY-MM-DD") and time ("HH:mm") to UTC epoch milliseconds.
 * If end_time is earlier than start_time, it is treated as overnight (+24 hours).
 */
export function getShiftTimeInterval(
  shiftDate: string,
  startTime: string,
  endTime: string
): { startEpoch: number; endEpoch: number } {
  const [y, m, d] = shiftDate.split("-").map(Number)
  const [sh, sm] = startTime.split(":").map(Number)
  const [eh, em] = endTime.split(":").map(Number)

  const startDate = new Date(Date.UTC(y, m - 1, d, sh || 0, sm || 0, 0))
  let endDate = new Date(Date.UTC(y, m - 1, d, eh || 0, em || 0, 0))

  if (endDate.getTime() <= startDate.getTime()) {
    // Overnight shift: ends the next calendar day (+24h)
    endDate = new Date(endDate.getTime() + 24 * 60 * 60 * 1000)
  }

  return {
    startEpoch: startDate.getTime(),
    endEpoch: endDate.getTime(),
  }
}

/**
 * Checks an incoming shift payload against existing logged shifts.
 * Supports cross-day overnight intervals via epoch math, 1-to-many multi-shift overlaps,
 * and classifies conflict types:
 * - exact_duplicate: Same date, same start & end time, same workplace, same rate & break.
 * - pay_break_update: Same date, same start & end time, same workplace, different rate or break.
 * - double_booking: Same date, same start & end time, different workplace.
 * - time_overlap: Overlapping time intervals across calendar days.
 * - multi_overlap: Overlaps with 2 or more existing shifts.
 */
export function detectShiftConflict(
  incoming: ShiftFormValues,
  existingShifts: Shift[],
  excludeShiftId?: string
): ShiftConflictResult {
  if (!incoming.shift_date || !incoming.start_time || !incoming.end_time) {
    return {
      hasConflict: false,
      conflictType: null,
      conflictingShift: null,
      conflictingShifts: [],
      isIntraBatch: false,
    }
  }

  const incomingInterval = getShiftTimeInterval(
    incoming.shift_date,
    incoming.start_time,
    incoming.end_time
  )
  const incomingWorkplace = (incoming.workplace_name || "").trim().toLowerCase()
  const incomingStartMin = parseTimeToMinutes(incoming.start_time)
  const incomingEndMin = parseTimeToMinutes(incoming.end_time)
  const incomingIsExactOvernight = incomingEndMin <= incomingStartMin

  const overlappingShifts: Shift[] = []
  let exactMatchShift: Shift | null = null
  let exactMatchType: ShiftConflictType | null = null

  for (const existing of existingShifts) {
    if (excludeShiftId && existing.id === excludeShiftId) continue
    if (!existing.shift_date || !existing.start_time || !existing.end_time) continue

    const existingInterval = getShiftTimeInterval(
      existing.shift_date,
      existing.start_time,
      existing.end_time
    )
    const existingWorkplace = (existing.workplace_name || "").trim().toLowerCase()

    // Check exact same date and same start & end time strings
    const isSameDate = existing.shift_date === incoming.shift_date
    const isExactTime =
      isSameDate &&
      existing.start_time.slice(0, 5) === incoming.start_time.slice(0, 5) &&
      existing.end_time.slice(0, 5) === incoming.end_time.slice(0, 5)

    if (isExactTime) {
      exactMatchShift = existing
      if (existingWorkplace === incomingWorkplace) {
        const isSameRate = Number(incoming.hourly_rate ?? 0) === Number(existing.hourly_rate ?? 0)
        const isSameBreak = Number(incoming.break_duration ?? 0) === Number(existing.break_duration ?? 0)

        if (isSameRate && isSameBreak) {
          exactMatchType = existing.id.startsWith("temp-") ? "intra_batch_clone" : "exact_duplicate"
        } else {
          exactMatchType = "pay_break_update"
        }
      } else {
        exactMatchType = "double_booking"
      }
      break
    }

    // Interval overlap: max(start1, start2) < min(end1, end2)
    const isIntervalOverlap =
      Math.max(incomingInterval.startEpoch, existingInterval.startEpoch) <
      Math.min(incomingInterval.endEpoch, existingInterval.endEpoch)

    if (isIntervalOverlap) {
      overlappingShifts.push(existing)
    }
  }

  // Exact time collision takes highest priority
  if (exactMatchShift && exactMatchType) {
    return {
      hasConflict: true,
      conflictType: exactMatchType,
      conflictingShift: exactMatchShift,
      conflictingShifts: [exactMatchShift],
      isIntraBatch: exactMatchShift.id.startsWith("temp-"),
    }
  }

  // Multi-shift overlap (1-to-many)
  if (overlappingShifts.length > 1) {
    return {
      hasConflict: true,
      conflictType: "multi_overlap",
      conflictingShift: overlappingShifts[0],
      conflictingShifts: overlappingShifts,
      isIntraBatch: overlappingShifts.some((s) => s.id.startsWith("temp-")),
    }
  }

  // Single shift overlap
  if (overlappingShifts.length === 1) {
    const single = overlappingShifts[0]
    return {
      hasConflict: true,
      conflictType: "time_overlap",
      conflictingShift: single,
      conflictingShifts: [single],
      isIntraBatch: single.id.startsWith("temp-"),
    }
  }

  return {
    hasConflict: false,
    conflictType: null,
    conflictingShift: null,
    conflictingShifts: [],
    isIntraBatch: false,
  }
}


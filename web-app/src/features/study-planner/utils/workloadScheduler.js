import { parseTimeToMinutes } from './sessionUtils'
import { toISODate } from '../../../utils/taskAdapter'

function formatMinutesToHHMM(mins) {
  const clamped = Math.max(0, Math.min(1439, Math.round(mins)))
  const h = String(Math.floor(clamped / 60)).padStart(2, '0')
  const m = String(clamped % 60).padStart(2, '0')
  return `${h}:${m}`
}

function getPreferredWindow(preference, dayStart, dayEnd) {
  if (preference === 'morning') {
    return { prefStart: Math.max(dayStart, 7 * 60), prefEnd: Math.min(dayEnd, 12 * 60 + 30) }
  }
  if (preference === 'afternoon') {
    return { prefStart: Math.max(dayStart, 12 * 60 + 30), prefEnd: Math.min(dayEnd, 18 * 60) }
  }
  if (preference === 'evening') {
    return { prefStart: Math.max(dayStart, 17 * 60 + 30), prefEnd: Math.min(dayEnd, dayEnd) }
  }
  return { prefStart: dayStart, prefEnd: dayEnd }
}

/**
 * Generates intelligent, conflict-free study session suggestions for a task
 * or published assignment WITHOUT modifying existing schedules.
 *
 * Honors:
 *  - Deadline (supports both `due_at` ISO timestamp and `deadline` YYYY-MM-DD)
 *  - Remaining estimated effort (subtracts already-scheduled linked sessions)
 *  - Existing study & personal goal sessions
 *  - Weekday / weekend protected sleep windows
 *  - Break buffer preferences between adjacent sessions
 *  - Max session block length and preferred time of day
 */
export function generateAssignmentStudySuggestions({
  assignment,
  effortMinutes,
  existingSessions = [],
  sleepSettings = null,
  maxBlockMinutes = 90,
  preferredWindow = 'balanced',
  breakOverrideMinutes = null,
  maxDailyMinutes = 240,
  subtractAlreadyLinked = true,
  now = new Date(),
}) {
  const assignmentId = assignment?.id || 'task'
  const assignmentTitle = assignment?.title || 'Study Task'

  const rawTarget = Math.max(
    15,
    Number(effortMinutes) ||
    Number(assignment?.effortMinutes) ||
    Number(assignment?.estimated_effort_minutes) ||
    Math.round((Number(assignment?.estimatedHours) || 1) * 60)
  )

  const alreadyScheduledMinutes = subtractAlreadyLinked
    ? existingSessions
      .filter((s) => s.linkedTaskId === assignment?.id)
      .reduce((sum, s) => sum + (Number(s.durationMinutes) || 0), 0)
    : 0

  const targetMinutes = subtractAlreadyLinked
    ? Math.max(0, rawTarget - alreadyScheduledMinutes)
    : rawTarget

  if (targetMinutes === 0) {
    return {
      suggestions: [],
      targetMinutes: rawTarget,
      alreadyScheduledMinutes,
      neededMinutes: 0,
      suggestedMinutes: 0,
      unscheduledMinutes: 0,
      totalAvailableMinutes: 0,
      warning: '',
      fullyScheduled: true,
    }
  }

  const dueStr =
    assignment?.due_at ||
    (assignment?.deadline ? `${assignment.deadline}T23:59:00` : '')
  const dueDate = dueStr ? new Date(dueStr) : null

  if (!dueDate || Number.isNaN(dueDate.getTime()) || dueDate <= now) {
    return {
      suggestions: [],
      targetMinutes: rawTarget,
      alreadyScheduledMinutes,
      neededMinutes: targetMinutes,
      suggestedMinutes: 0,
      unscheduledMinutes: targetMinutes,
      totalAvailableMinutes: 0,
      warning:
        'This deadline is in the past or invalid. Adjust the due date to generate future study slots.',
      fullyScheduled: false,
    }
  }

  const breakMins = Math.max(
    0,
    breakOverrideMinutes !== null
      ? Number(breakOverrideMinutes)
      : Number(sleepSettings?.breakMinutes ?? 15)
  )
  const blockCap = Math.max(30, Math.min(180, Number(maxBlockMinutes) || 90))
  const dailyCap = Math.max(60, Number(maxDailyMinutes) || 240)

  const suggestions = []
  let remaining = targetMinutes
  let totalAvailableMinutes = 0

  const cursor = new Date(now)
  cursor.setHours(0, 0, 0, 0)
  const endDay = new Date(dueDate)
  endDay.setHours(0, 0, 0, 0)

  // Safety guard: plan up to 45 days ahead
  const maxDays = 45
  let dayCount = 0

  while (cursor <= endDay && dayCount < maxDays) {
    dayCount += 1
    const dateStr = toISODate(cursor)
    const isWeekend = cursor.getDay() === 0 || cursor.getDay() === 6
    const schedule = isWeekend ? sleepSettings?.weekend : sleepSettings?.weekday
    const wakeMins = parseTimeToMinutes(schedule?.wakeTime || '07:00')
    const bedMins = parseTimeToMinutes(schedule?.bedtime || '23:00')

    const dayStart = Number.isNaN(wakeMins) ? 420 : wakeMins
    const dayEnd = Number.isNaN(bedMins) || bedMins <= dayStart ? 1380 : bedMins

    const isToday = dateStr === toISODate(now)
    const nowMins = now.getHours() * 60 + now.getMinutes()
    const roundedNow = Math.ceil((nowMins + 15) / 15) * 15
    const effectiveStart = isToday ? Math.max(dayStart, roundedNow) : dayStart

    const isDueDay = dateStr === toISODate(dueDate)
    const dueMins = dueDate.getHours() * 60 + dueDate.getMinutes()
    const effectiveEnd = isDueDay ? Math.min(dayEnd, dueMins) : dayEnd

    if (effectiveEnd - effectiveStart >= 30) {
      const dayExisting = existingSessions
        .filter((s) => s.date === dateStr)
        .map((s) => {
          const start = parseTimeToMinutes(s.startTime)
          const dur = Number(s.durationMinutes) || 0
          return {
            start: start - breakMins,
            end: start + dur + breakMins,
            rawDur: dur,
          }
        })
        .sort((a, b) => a.start - b.start)

      const existingLoadToday = dayExisting.reduce((sum, s) => sum + s.rawDur, 0)
      let dayBudget = Math.max(0, dailyCap - existingLoadToday)

      // Collect free gaps across the full awake day
      const rawGaps = []
      let slotStart = effectiveStart
      for (const busy of [...dayExisting, { start: effectiveEnd, end: effectiveEnd }]) {
        const gapEnd = Math.min(busy.start, effectiveEnd)
        const gapStart = Math.max(slotStart, effectiveStart)
        if (gapEnd - gapStart >= 30) {
          rawGaps.push({ start: gapStart, end: gapEnd })
          totalAvailableMinutes += gapEnd - gapStart
        }
        slotStart = Math.max(slotStart, busy.end)
      }

      // Prioritize gaps inside user's preferred window, then fallback to remaining gaps
      const { prefStart, prefEnd } = getPreferredWindow(preferredWindow, effectiveStart, effectiveEnd)
      const scoredGaps = [...rawGaps].sort((a, b) => {
        const aOverlap = Math.max(0, Math.min(a.end, prefEnd) - Math.max(a.start, prefStart))
        const bOverlap = Math.max(0, Math.min(b.end, prefEnd) - Math.max(b.start, prefStart))
        if (bOverlap !== aOverlap) return bOverlap - aOverlap
        return a.start - b.start
      })

      for (const gap of scoredGaps) {
        if (remaining <= 0 || dayBudget < 30) break

        let chunkStart = gap.start
        // Nudge start toward preferred window start if gap spans into it
        if (preferredWindow !== 'balanced' && chunkStart < prefStart && gap.end - prefStart >= 30) {
          chunkStart = prefStart
        }

        while (gap.end - chunkStart >= 30 && remaining > 0 && dayBudget >= 30) {
          const usable = gap.end - chunkStart
          const chunk = Math.min(remaining, Math.min(usable, blockCap, dayBudget))
          // Snap down to 15-min increments for clean scheduling
          const snapped = chunk >= 30 ? Math.max(30, Math.floor(chunk / 15) * 15) : chunk
          const labelPrefix = assignment?.subjectCode ? `${assignment.subjectCode}: ` : ''

          suggestions.push({
            tempId: `${assignmentId}_${dateStr}_${chunkStart}`,
            title: `${labelPrefix}${assignmentTitle}`,
            date: dateStr,
            startTime: formatMinutesToHHMM(chunkStart),
            durationMinutes: snapped,
            linkedTaskId: assignment?.id || '',
            linkedGoalId: '',
            reason:
              preferredWindow !== 'balanced' &&
                chunkStart >= prefStart &&
                chunkStart < prefEnd
                ? `Matches ${preferredWindow} focus preference`
                : isDueDay
                  ? 'Final buffer before deadline'
                  : 'Open slot honoring sleep & break buffer',
          })

          remaining -= snapped
          dayBudget -= snapped
          chunkStart += snapped + breakMins
        }
      }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  // Sort suggestions chronologically for display
  suggestions.sort((a, b) => a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime))

  const suggestedMinutes = suggestions.reduce((sum, s) => sum + s.durationMinutes, 0)

  return {
    suggestions,
    targetMinutes: rawTarget,
    alreadyScheduledMinutes,
    neededMinutes: targetMinutes,
    suggestedMinutes,
    unscheduledMinutes: Math.max(0, remaining),
    totalAvailableMinutes,
    warning:
      remaining > 0
        ? `Insufficient protected capacity before deadline — ${remaining} min could not be placed. Try increasing block length, reducing break buffer, or adjusting daily cap.`
        : '',
    fullyScheduled: false,
  }
}
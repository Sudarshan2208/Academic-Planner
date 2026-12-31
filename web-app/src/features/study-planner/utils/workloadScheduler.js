import { parseTimeToMinutes } from './sessionUtils'
import {
  formatMinutesToHHMM,
  getBlockedBlocksForDate,
} from '../../sleep-settings/utils/sleepUtils'
import { toISODate } from '../../../utils/taskAdapter'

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
 *  - Deadline (supports both `due_at` and `deadline`)
 *  - Remaining estimated effort (subtracts already-scheduled linked sessions)
 *  - Existing study & personal goal sessions
 *  - Weekday / weekend protected sleep windows
 *  - Daily irremovable commitments (class hours, commute, labs, etc.)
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
      const busySessions = existingSessions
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

      // Include irremovable daily commitments (class hours, commute, etc.)
      const busyCommitments = getBlockedBlocksForDate(dateStr, sleepSettings).map((b) => ({
        start: b.start,
        end: b.end,
        rawDur: 0,
      }))

      const dayBusy = [...busySessions, ...busyCommitments].sort((a, b) => a.start - b.start)
      const existingLoadToday = busySessions.reduce((sum, s) => sum + s.rawDur, 0)
      let dayBudget = Math.max(0, dailyCap - existingLoadToday)

      const rawGaps = []
      let slotStart = effectiveStart
      for (const busy of [...dayBusy, { start: effectiveEnd, end: effectiveEnd }]) {
        const gapEnd = Math.min(busy.start, effectiveEnd)
        const gapStart = Math.max(slotStart, effectiveStart)
        if (gapEnd - gapStart >= 30) {
          rawGaps.push({ start: gapStart, end: gapEnd })
          totalAvailableMinutes += gapEnd - gapStart
        }
        slotStart = Math.max(slotStart, busy.end)
      }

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
        if (preferredWindow !== 'balanced' && chunkStart < prefStart && gap.end - prefStart >= 30) {
          chunkStart = prefStart
        }

        while (gap.end - chunkStart >= 30 && remaining > 0 && dayBudget >= 30) {
          const usable = gap.end - chunkStart
          const chunk = Math.min(remaining, Math.min(usable, blockCap, dayBudget))
          const snapped = chunk >= 30 ? Math.max(30, Math.floor(chunk / 15) * 15) : chunk
          const labelPrefix = assignment?.subjectCode ? `${assignment.subjectCode}: ` : ''

          suggestions.push({
            tempId: `${assignment.id}_${dateStr}_${chunkStart}`,
            title: `${labelPrefix}${assignment.title}`,
            date: dateStr,
            startTime: formatMinutesToHHMM(chunkStart),
            durationMinutes: snapped,
            linkedTaskId: assignment.id,
            linkedGoalId: '',
            reason:
              preferredWindow !== 'balanced' &&
              chunkStart >= prefStart &&
              chunkStart < prefEnd
                ? `Matches ${preferredWindow} preference`
                : isDueDay
                  ? 'Open slot before deadline'
                  : 'Free slot outside sleep & classes',
          })

          remaining -= snapped
          dayBudget -= snapped
          chunkStart += snapped + breakMins
        }
      }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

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
        ? `Insufficient free time outside sleep and daily commitments — ${remaining} min could not be placed.`
        : '',
    fullyScheduled: false,
  }
}

import { parseTimeToMinutes } from './sessionUtils'

function toISODate(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatMinutesToHHMM(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, '0')
  const m = String(mins % 60).padStart(2, '0')
  return `${h}:${m}`
}

/**
 * Generates suggested study sessions for an assignment without overwriting
 * existing sessions or intruding on protected sleep/break windows.
 */
export function generateAssignmentStudySuggestions({
  assignment,
  effortMinutes,
  existingSessions = [],
  sleepSettings,
  now = new Date(),
}) {
  const targetMinutes = Math.max(15, Number(effortMinutes) || 60)
  const dueDate = new Date(assignment.due_at)
  if (Number.isNaN(dueDate.getTime()) || dueDate <= now) {
    return {
      suggestions: [],
      unscheduledMinutes: targetMinutes,
      totalAvailableMinutes: 0,
      warning: 'Assignment deadline is in the past or invalid.',
    }
  }

  const breakMins = Math.max(0, Number(sleepSettings?.breakMinutes ?? 15))
  const suggestions = []
  let remaining = targetMinutes
  let totalAvailableMinutes = 0

  const cursor = new Date(now)
  cursor.setHours(0, 0, 0, 0)
  const endDay = new Date(dueDate)
  endDay.setHours(0, 0, 0, 0)

  while (cursor <= endDay && remaining > 0) {
    const dateStr = toISODate(cursor)
    const isWeekend = cursor.getDay() === 0 || cursor.getDay() === 6
    const schedule = isWeekend ? sleepSettings?.weekend : sleepSettings?.weekday
    const wakeMins = parseTimeToMinutes(schedule?.wakeTime || '07:00')
    const bedMins = parseTimeToMinutes(schedule?.bedtime || '23:00')

    const dayStart = Number.isNaN(wakeMins) ? 420 : wakeMins
    const dayEnd = Number.isNaN(bedMins) || bedMins <= dayStart ? 1380 : bedMins

    const isToday = dateStr === toISODate(now)
    const nowMins = now.getHours() * 60 + now.getMinutes()
    const effectiveStart = isToday ? Math.max(dayStart, nowMins + 15) : dayStart

    const isDueDay = dateStr === toISODate(dueDate)
    const dueMins = dueDate.getHours() * 60 + dueDate.getMinutes()
    const effectiveEnd = isDueDay ? Math.min(dayEnd, dueMins) : dayEnd

    if (effectiveEnd - effectiveStart >= 30) {
      const daySessions = existingSessions
        .filter((s) => s.date === dateStr)
        .map((s) => {
          const start = parseTimeToMinutes(s.startTime)
          const dur = Number(s.durationMinutes) || 0
          return { start: start - breakMins, end: start + dur + breakMins }
        })
        .sort((a, b) => a.start - b.start)

      let slotStart = effectiveStart
      for (const busy of [...daySessions, { start: effectiveEnd, end: effectiveEnd }]) {
        const gap = Math.min(busy.start, effectiveEnd) - slotStart
        if (gap >= 30) {
          totalAvailableMinutes += gap
          if (remaining > 0) {
            const chunk = Math.min(remaining, Math.min(gap, 90))
            suggestions.push({
              tempId: `${assignment.id}_${dateStr}_${slotStart}`,
              title: `Study: ${assignment.title}`,
              date: dateStr,
              startTime: formatMinutesToHHMM(slotStart),
              durationMinutes: chunk,
              linkedTaskId: assignment.id,
              linkedGoalId: '',
            })
            remaining -= chunk
          }
        }
        slotStart = Math.max(slotStart, busy.end)
      }
    }

    cursor.setDate(cursor.getDate() + 1)
  }

  return {
    suggestions,
    unscheduledMinutes: remaining,
    totalAvailableMinutes,
    warning:
      remaining > 0
        ? `Insufficient available time before deadline (${remaining} min unscheduled).`
        : '',
  }
}

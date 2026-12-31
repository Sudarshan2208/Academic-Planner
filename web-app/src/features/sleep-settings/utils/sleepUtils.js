import {
  parseISODate,
  parseTimeToMinutes,
} from '../../study-planner/utils/sessionUtils'

export const SLEEP_STORAGE_KEY = 'academic_planner_sleep_settings_v1'

export const DEFAULT_SLEEP_SETTINGS = {
  weekday: {
    bedtime: '23:00',
    wakeTime: '07:00',
  },
  weekend: {
    bedtime: '00:00',
    wakeTime: '08:00',
  },
  breakMinutes: 15,
  blockedBlocks: [],
}

export const DAY_LABELS = [
  { id: 1, short: 'Mon' },
  { id: 2, short: 'Tue' },
  { id: 3, short: 'Wed' },
  { id: 4, short: 'Thu' },
  { id: 5, short: 'Fri' },
  { id: 6, short: 'Sat' },
  { id: 0, short: 'Sun' },
]

export function formatMinutesToHHMM(mins) {
  const clamped = Math.max(0, Math.min(1439, Math.round(mins)))
  const h = String(Math.floor(clamped / 60)).padStart(2, '0')
  const m = String(clamped % 60).padStart(2, '0')
  return `${h}:${m}`
}

export function calculateSleepDurationMinutes(bedtime, wakeTime) {
  const bedMins = parseTimeToMinutes(bedtime)
  const wakeMins = parseTimeToMinutes(wakeTime)
  if (Number.isNaN(bedMins) || Number.isNaN(wakeMins)) return NaN

  let diff = wakeMins - bedMins
  if (diff <= 0) diff += 1440
  return diff
}

export function formatDurationHoursMinutes(totalMinutes) {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0h 0m'
  const hours = Math.floor(totalMinutes / 60)
  const mins = Math.round(totalMinutes % 60)
  if (mins === 0) return `${hours}h`
  return `${hours}h ${mins}m`
}

export function validateSleepSettings(settings) {
  const errors = {}

  for (const period of ['weekday', 'weekend']) {
    const schedule = settings?.[period]
    const bedMins = parseTimeToMinutes(schedule?.bedtime)
    const wakeMins = parseTimeToMinutes(schedule?.wakeTime)

    if (Number.isNaN(bedMins)) {
      errors[`${period}.bedtime`] = 'Valid bedtime is required.'
    }
    if (Number.isNaN(wakeMins)) {
      errors[`${period}.wakeTime`] = 'Valid wake-up time is required.'
    }
    if (!Number.isNaN(bedMins) && !Number.isNaN(wakeMins)) {
      const duration = calculateSleepDurationMinutes(
        schedule.bedtime,
        schedule.wakeTime
      )
      if (duration < 60 || duration > 960) {
        errors[`${period}.duration`] =
          'Sleep duration must be between 1 and 16 hours.'
      }
    }
  }

  const breakMins = Number(settings?.breakMinutes)
  if (!Number.isFinite(breakMins) || breakMins < 0 || breakMins > 120) {
    errors.breakMinutes = 'Break duration must be between 0 and 120 minutes.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function isWeekendDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false
  const day = parseISODate(dateStr).getDay()
  return day === 0 || day === 6
}

export function getBlockedBlocksForDate(dateStr, sleepSettings) {
  const blocks = Array.isArray(sleepSettings?.blockedBlocks)
    ? sleepSettings.blockedBlocks
    : []
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return []
  const dayOfWeek = parseISODate(dateStr).getDay()
  return blocks
    .filter((b) => Array.isArray(b.days) && b.days.includes(dayOfWeek))
    .map((b) => {
      const start = parseTimeToMinutes(b.startTime)
      const end = parseTimeToMinutes(b.endTime)
      return { ...b, start, end }
    })
    .filter((b) => !Number.isNaN(b.start) && !Number.isNaN(b.end) && b.end > b.start)
    .sort((a, b) => a.start - b.start)
}

export function getSleepIntervalsForDate(dateStr, sleepSettings) {
  if (!sleepSettings) return []
  const schedule = isWeekendDate(dateStr)
    ? sleepSettings.weekend
    : sleepSettings.weekday
  const bed = parseTimeToMinutes(schedule?.bedtime)
  const wake = parseTimeToMinutes(schedule?.wakeTime)
  if (Number.isNaN(bed) || Number.isNaN(wake)) return []

  if (bed < wake) {
    return [[bed, wake]]
  }
  return [
    [0, wake],
    [bed, 1440],
  ]
}

export function sessionConflictsWithSleep(session, sleepSettings) {
  if (!session || !sleepSettings) return false
  const start = parseTimeToMinutes(session.startTime)
  const duration = Number(session.durationMinutes)
  if (Number.isNaN(start) || !Number.isFinite(duration) || duration <= 0) {
    return false
  }

  const schedule = isWeekendDate(session.date)
    ? sleepSettings.weekend
    : sleepSettings.weekday

  const bed = parseTimeToMinutes(schedule?.bedtime)
  const wake = parseTimeToMinutes(schedule?.wakeTime)
  if (Number.isNaN(bed) || Number.isNaN(wake)) return false

  const end = start + duration
  const sleepIntervals = []
  if (bed < wake) {
    sleepIntervals.push([bed, wake], [bed + 1440, wake + 1440])
  } else {
    sleepIntervals.push([0, wake], [bed, 1440 + wake])
  }

  return sleepIntervals.some(([sStart, sEnd]) => start < sEnd && sStart < end)
}

export function sessionConflictsWithCommitment(session, sleepSettings) {
  if (!session || !sleepSettings) return null
  const start = parseTimeToMinutes(session.startTime)
  const duration = Number(session.durationMinutes)
  if (Number.isNaN(start) || !Number.isFinite(duration) || duration <= 0) {
    return null
  }
  const end = start + duration
  const blocks = getBlockedBlocksForDate(session.date, sleepSettings)
  return blocks.find((b) => start < b.end && b.start < end) || null
}

/**
 * Merges overlapping [start, end] minute intervals inside [0, 1440].
 */
function mergeIntervals(intervals) {
  const sorted = intervals
    .map(([s, e]) => [Math.max(0, s), Math.min(1440, e)])
    .filter(([s, e]) => e > s)
    .sort((a, b) => a[0] - b[0])
  const merged = []
  for (const [s, e] of sorted) {
    if (merged.length === 0 || s > merged[merged.length - 1][1]) {
      merged.push([s, e])
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e)
    }
  }
  return merged
}

/**
 * Returns remaining free time slots on a date after subtracting:
 *   1. Protected sleep hours
 *   2. Daily irremovable commitments (classes, commute, labs, etc.)
 *   3. Existing scheduled study sessions (+ optional break buffer)
 */
export function getFreeSlotsForDate(
  dateStr,
  existingSessions = [],
  sleepSettings = null,
  excludeSessionId = null,
  minSlotMinutes = 30
) {
  if (!dateStr) return []
  const breakMins = Math.max(0, Number(sleepSettings?.breakMinutes ?? 15))
  const busy = []

  getSleepIntervalsForDate(dateStr, sleepSettings).forEach((iv) => busy.push(iv))
  getBlockedBlocksForDate(dateStr, sleepSettings).forEach((b) => {
    busy.push([b.start, b.end])
  })

  existingSessions
    .filter((s) => s.date === dateStr && s.id !== excludeSessionId)
    .forEach((s) => {
      const start = parseTimeToMinutes(s.startTime)
      const dur = Number(s.durationMinutes) || 0
      if (!Number.isNaN(start) && dur > 0) {
        busy.push([start - breakMins, start + dur + breakMins])
      }
    })

  const merged = mergeIntervals(busy)
  const free = []
  let cursor = 0
  for (const [s, e] of merged) {
    if (s - cursor >= minSlotMinutes) {
      free.push({
        start: cursor,
        end: s,
        startTime: formatMinutesToHHMM(cursor),
        endTime: formatMinutesToHHMM(s),
        durationMinutes: s - cursor,
      })
    }
    cursor = Math.max(cursor, e)
  }
  if (1440 - cursor >= minSlotMinutes) {
    free.push({
      start: cursor,
      end: 1440,
      startTime: formatMinutesToHHMM(cursor),
      endTime: formatMinutesToHHMM(1440 - 1),
      durationMinutes: 1440 - cursor,
    })
  }
  return free
}

/**
 * Produces normalized 24-hour visual segments for rendering timelines.
 */
export function getDayTimelineSegments(
  dateStr,
  existingSessions = [],
  sleepSettings = null,
  excludeSessionId = null
) {
  const segments = []
  getSleepIntervalsForDate(dateStr, sleepSettings).forEach(([start, end]) => {
    segments.push({ start, end, type: 'sleep', label: 'Sleep' })
  })
  getBlockedBlocksForDate(dateStr, sleepSettings).forEach((b) => {
    segments.push({ start: b.start, end: b.end, type: 'commitment', label: b.title || b.category })
  })
  existingSessions
    .filter((s) => s.date === dateStr && s.id !== excludeSessionId)
    .forEach((s) => {
      const start = parseTimeToMinutes(s.startTime)
      const dur = Number(s.durationMinutes) || 0
      if (!Number.isNaN(start) && dur > 0) {
        segments.push({
          start,
          end: Math.min(1440, start + dur),
          type: 'session',
          label: s.title,
        })
      }
    })
  return segments
}

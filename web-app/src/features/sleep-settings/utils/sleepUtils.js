import {
  parseISODate,
  parseTimeToMinutes,
} from '../../study-planner/utils/sessionUtils';

export const SLEEP_STORAGE_KEY = 'academic_planner_sleep_settings_v1';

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
};

/**
 * Calculates sleep duration in minutes, handling overnight schedules.
 * Returns NaN if either time is invalid.
 */
export function calculateSleepDurationMinutes(bedtime, wakeTime) {
  const bedMins = parseTimeToMinutes(bedtime);
  const wakeMins = parseTimeToMinutes(wakeTime);
  if (Number.isNaN(bedMins) || Number.isNaN(wakeMins)) return NaN;

  let diff = wakeMins - bedMins;
  if (diff <= 0) {
    diff += 1440;
  }
  return diff;
}

/**
 * Formats minutes as "Xh Ym".
 */
export function formatDurationHoursMinutes(totalMinutes) {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return '0h 0m';
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours}h ${mins}m`;
}

/**
 * Validates weekday/weekend sleep schedules and break duration.
 */
export function validateSleepSettings(settings) {
  const errors = {};

  for (const period of ['weekday', 'weekend']) {
    const schedule = settings?.[period];
    const bedMins = parseTimeToMinutes(schedule?.bedtime);
    const wakeMins = parseTimeToMinutes(schedule?.wakeTime);

    if (Number.isNaN(bedMins)) {
      errors[`${period}.bedtime`] = 'Valid bedtime is required.';
    }
    if (Number.isNaN(wakeMins)) {
      errors[`${period}.wakeTime`] = 'Valid wake-up time is required.';
    }
    if (!Number.isNaN(bedMins) && !Number.isNaN(wakeMins)) {
      const duration = calculateSleepDurationMinutes(
        schedule.bedtime,
        schedule.wakeTime
      );
      if (duration < 60 || duration > 960) {
        errors[`${period}.duration`] =
          'Sleep duration must be between 1 and 16 hours.';
      }
    }
  }

  const breakMins = Number(settings?.breakMinutes);
  if (!Number.isFinite(breakMins) || breakMins < 0 || breakMins > 120) {
    errors.breakMinutes = 'Break duration must be between 0 and 120 minutes.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Returns true if YYYY-MM-DD falls on Saturday or Sunday.
 */
export function isWeekendDate(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const day = parseISODate(dateStr).getDay();
  return day === 0 || day === 6;
}

/**
 * Checks whether a study session overlaps with protected sleep hours.
 */
export function sessionConflictsWithSleep(session, sleepSettings) {
  if (!session || !sleepSettings) return false;
  const start = parseTimeToMinutes(session.startTime);
  const duration = Number(session.durationMinutes);
  if (Number.isNaN(start) || !Number.isFinite(duration) || duration <= 0) {
    return false;
  }

  const schedule = isWeekendDate(session.date)
    ? sleepSettings.weekend
    : sleepSettings.weekday;

  const bed = parseTimeToMinutes(schedule?.bedtime);
  const wake = parseTimeToMinutes(schedule?.wakeTime);
  if (Number.isNaN(bed) || Number.isNaN(wake)) return false;

  const end = start + duration;

  // Build sleep intervals within [0, 1440) and [1440, 2880) if session crosses midnight
  const sleepIntervals = [];
  if (bed < wake) {
    sleepIntervals.push([bed, wake], [bed + 1440, wake + 1440]);
  } else {
    // Overnight: e.g. 23:00 -> 07:00 means [0, wake) and [bed, 1440 + wake)
    sleepIntervals.push([0, wake], [bed, 1440 + wake]);
  }

  return sleepIntervals.some(
    ([sStart, sEnd]) => start < sEnd && sStart < end
  );
}

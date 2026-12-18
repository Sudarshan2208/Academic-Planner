export const STORAGE_KEY = 'academic_planner_study_sessions_v1';

export const MIN_DURATION_MINUTES = 15;
export const MAX_DURATION_MINUTES = 480;

/**
 * Formats a Date object as YYYY-MM-DD in local time.
 */
export function formatDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's date as YYYY-MM-DD in local time.
 */
export function getTodayISO() {
  return formatDateISO(new Date());
}

/**
 * Parses a YYYY-MM-DD string into a local Date at midnight.
 */
export function parseISODate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Shifts a YYYY-MM-DD date string by a number of days.
 */
export function shiftDate(dateStr, days) {
  const d = parseISODate(dateStr);
  d.setDate(d.getDate() + days);
  return formatDateISO(d);
}

/**
 * Returns the 7 days (Monday through Sunday) of the week containing anchorDateStr.
 */
export function getWeekDays(anchorDateStr) {
  const anchor = parseISODate(anchorDateStr);
  const dayOfWeek = anchor.getDay(); // 0 = Sun, 1 = Mon, ...
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + diffToMonday);

  const todayStr = getTodayISO();
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = formatDateISO(d);
    days.push({
      dateStr,
      weekday: d.toLocaleDateString(undefined, { weekday: 'short' }),
      dayNumber: d.getDate(),
      monthShort: d.toLocaleDateString(undefined, { month: 'short' }),
      fullLabel: d.toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }),
      isToday: dateStr === todayStr,
    });
  }
  return days;
}

/**
 * Parses "HH:MM" into minutes since midnight. Returns NaN if invalid.
 */
export function parseTimeToMinutes(timeStr) {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) {
    return NaN;
  }
  const [hours, minutes] = timeStr.split(':').map(Number);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return NaN;
  }
  return hours * 60 + minutes;
}

/**
 * Formats minutes since midnight as "HH:MM".
 */
export function formatMinutesToTime(totalMinutes) {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440;
  const hours = String(Math.floor(clamped / 60)).padStart(2, '0');
  const mins = String(clamped % 60).padStart(2, '0');
  return `${hours}:${mins}`;
}

/**
 * Formats "HH:MM" into a readable 12-hour time string (e.g., "2:30 PM").
 */
export function formatTimeDisplay(timeStr) {
  const mins = parseTimeToMinutes(timeStr);
  if (Number.isNaN(mins)) return timeStr;
  const hours24 = Math.floor(mins / 60);
  const minutes = mins % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`;
}

/**
 * Computes end time string "HH:MM" for a session.
 */
export function getSessionEndTime(startTime, durationMinutes) {
  const start = parseTimeToMinutes(startTime);
  if (Number.isNaN(start)) return '';
  return formatMinutesToTime(start + Number(durationMinutes));
}

/**
 * Checks whether two study sessions overlap on the same date.
 */
export function sessionsOverlap(a, b) {
  if (!a || !b || a.date !== b.date) return false;
  const startA = parseTimeToMinutes(a.startTime);
  const startB = parseTimeToMinutes(b.startTime);
  if (Number.isNaN(startA) || Number.isNaN(startB)) return false;

  const endA = startA + Number(a.durationMinutes);
  const endB = startB + Number(b.durationMinutes);
  return startA < endB && startB < endA;
}

/**
 * Returns a Set of session IDs that overlap with at least one other session.
 */
export function findOverlappingSessionIds(sessions) {
  const overlappingIds = new Set();
  for (let i = 0; i < sessions.length; i++) {
    for (let j = i + 1; j < sessions.length; j++) {
      if (sessionsOverlap(sessions[i], sessions[j])) {
        overlappingIds.add(sessions[i].id);
        overlappingIds.add(sessions[j].id);
      }
    }
  }
  return overlappingIds;
}

/**
 * Finds all existing sessions that conflict with a candidate session.
 */
export function findConflictsForCandidate(candidate, sessions, excludeId = null) {
  return sessions.filter(
    (s) => s.id !== excludeId && sessionsOverlap(candidate, s)
  );
}

/**
 * Validates study session form input.
 */
export function validateSessionInput(input) {
  const errors = {};

  const title = (input.title || '').trim();
  if (!title) {
    errors.title = 'Session title is required.';
  } else if (title.length > 100) {
    errors.title = 'Title must be 100 characters or fewer.';
  }

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'A valid date is required.';
  }

  const startMins = parseTimeToMinutes(input.startTime);
  if (Number.isNaN(startMins)) {
    errors.startTime = 'A valid start time is required.';
  }

  const duration = Number(input.durationMinutes);
  if (
    !Number.isFinite(duration) ||
    duration < MIN_DURATION_MINUTES ||
    duration > MAX_DURATION_MINUTES
  ) {
    errors.durationMinutes = `Duration must be between ${MIN_DURATION_MINUTES} and ${MAX_DURATION_MINUTES} minutes.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

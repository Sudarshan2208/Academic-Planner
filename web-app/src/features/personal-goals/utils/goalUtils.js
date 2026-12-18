import { getTodayISO, getWeekDays } from '../../study-planner/utils/sessionUtils';

export const GOALS_STORAGE_KEY = 'academic_planner_personal_goals_v1';

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const MIN_WEEKLY_HOURS = 0.5;
export const MAX_WEEKLY_HOURS = 80;

/**
 * Validates personal goal form input.
 */
export function validateGoalInput(input) {
  const errors = {};

  const title = (input.title || '').trim();
  if (!title) {
    errors.title = 'Goal title is required.';
  } else if (title.length > 100) {
    errors.title = 'Title must be 100 characters or fewer.';
  }

  const description = (input.description || '').trim();
  if (description.length > 400) {
    errors.description = 'Description must be 400 characters or fewer.';
  }

  const weeklyHours = Number(input.weeklyTargetHours);
  if (
    !Number.isFinite(weeklyHours) ||
    weeklyHours < MIN_WEEKLY_HOURS ||
    weeklyHours > MAX_WEEKLY_HOURS
  ) {
    errors.weeklyTargetHours = `Weekly target hours must be between ${MIN_WEEKLY_HOURS} and ${MAX_WEEKLY_HOURS}.`;
  }

  if (input.targetDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.targetDate)) {
    errors.targetDate = 'Target date must be a valid date.';
  }

  const validPriorities = PRIORITY_OPTIONS.map((p) => p.value);
  if (!validPriorities.includes(input.priority)) {
    errors.priority = 'Please select a valid priority.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Computes total hours logged in the current week for a goal from linked study sessions.
 */
export function getWeeklyLoggedHours(goalId, sessions = []) {
  const currentWeekDates = new Set(
    getWeekDays(getTodayISO()).map((d) => d.dateStr)
  );

  const totalMinutes = sessions.reduce((sum, session) => {
    if (
      session.completed &&
      session.linkedGoalId === goalId &&
      currentWeekDates.has(session.date)
    ) {
      return sum + Number(session.durationMinutes || 0);
    }
    return sum;
  }, 0);

  return Math.round((totalMinutes / 60) * 10) / 10;
}

/**
 * Computes progress percentage (0-100) toward weeklyTargetHours.
 */
export function getGoalProgressPercent(loggedHours, weeklyTargetHours) {
  const target = Number(weeklyTargetHours);
  if (!Number.isFinite(target) || target <= 0) return 0;
  return Math.min(100, Math.round((loggedHours / target) * 100));
}

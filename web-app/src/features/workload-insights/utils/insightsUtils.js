import {
  getTodayISO,
  getWeekDays,
} from '../../study-planner/utils/sessionUtils';
import {
  calculateSleepDurationMinutes,
  isWeekendDate,
} from '../../sleep-settings/utils/sleepUtils';

const OVERLOAD_SCHEDULED_HOURS_THRESHOLD = 6;
const OVERLOAD_MIN_FREE_HOURS_THRESHOLD = 2;

function round1(num) {
  return Math.round(num * 10) / 10;
}

/**
 * Computes all Workload Insights metrics from shared sessions, goals, sleepSettings, and optional academicTasks.
 */
export function computeWorkloadInsights({
  sessions = [],
  goals = [],
  sleepSettings = null,
  academicTasks = [],
}) {
  const todayISO = getTodayISO();
  const weekDays = getWeekDays(todayISO);

  let todayScheduledMinutes = 0;
  let weeklyScheduledMinutes = 0;
  let weeklyCompletedMinutes = 0;

  const dailyBreakdown = weekDays.map((day) => {
    const daySessions = sessions.filter((s) => s.date === day.dateStr);
    const scheduledMinutes = daySessions.reduce(
      (sum, s) => sum + Number(s.durationMinutes || 0),
      0
    );
    const completedMinutes = daySessions.reduce(
      (sum, s) => (s.completed ? sum + Number(s.durationMinutes || 0) : sum),
      0
    );

    if (day.dateStr === todayISO) {
      todayScheduledMinutes += scheduledMinutes;
    }
    weeklyScheduledMinutes += scheduledMinutes;
    weeklyCompletedMinutes += completedMinutes;

    const schedule = sleepSettings
      ? isWeekendDate(day.dateStr)
        ? sleepSettings.weekend
        : sleepSettings.weekday
      : null;

    const sleepMinutes = schedule
      ? calculateSleepDurationMinutes(schedule.bedtime, schedule.wakeTime)
      : 0;
    const validSleepMinutes = Number.isFinite(sleepMinutes) ? sleepMinutes : 0;

    const availableMinutes = Math.max(
      0,
      1440 - validSleepMinutes - scheduledMinutes
    );

    const scheduledHours = round1(scheduledMinutes / 60);
    const completedHours = round1(completedMinutes / 60);
    const sleepHours = round1(validSleepMinutes / 60);
    const availableHours = round1(availableMinutes / 60);

    const isOverloaded =
      scheduledHours > OVERLOAD_SCHEDULED_HOURS_THRESHOLD ||
      availableHours < OVERLOAD_MIN_FREE_HOURS_THRESHOLD;
    const isFree = scheduledMinutes === 0;

    return {
      dateStr: day.dateStr,
      weekday: day.weekday,
      dayNumber: day.dayNumber,
      monthShort: day.monthShort,
      isToday: day.isToday,
      scheduledHours,
      completedHours,
      sleepHours,
      availableHours,
      isOverloaded,
      isFree,
    };
  });

  const weekDateSet = new Set(weekDays.map((d) => d.dateStr));
  const activeGoals = goals.filter((g) => !g.archived && !g.completed);

  const remainingGoalHours = round1(
    activeGoals.reduce((sum, goal) => {
      const loggedMinutes = sessions.reduce((mSum, s) => {
        if (s.linkedGoalId === goal.id && weekDateSet.has(s.date)) {
          return mSum + Number(s.durationMinutes || 0);
        }
        return mSum;
      }, 0);
      const remaining = Math.max(
        0,
        Number(goal.weeklyTargetHours || 0) - loggedMinutes / 60
      );
      return sum + remaining;
    }, 0)
  );

  const weeklyAvailableCapacityHours = round1(
    dailyBreakdown.reduce((sum, d) => sum + d.availableHours, 0)
  );

  const overloadedDays = dailyBreakdown.filter((d) => d.isOverloaded);
  const freeDays = dailyBreakdown.filter((d) => d.isFree);

  // Only surface upcoming/unscheduled high-priority tasks if shared task data exists
  const linkedTaskIds = new Set(
    sessions.map((s) => s.linkedTaskId).filter(Boolean)
  );
  const upcomingHighPriorityTasks = Array.isArray(academicTasks)
    ? academicTasks.filter(
        (task) =>
          !task.completed &&
          String(task.priority || '').toLowerCase() === 'high' &&
          !linkedTaskIds.has(task.id)
      )
    : [];

  return {
    todayScheduledHours: round1(todayScheduledMinutes / 60),
    weeklyScheduledHours: round1(weeklyScheduledMinutes / 60),
    weeklyCompletedHours: round1(weeklyCompletedMinutes / 60),
    remainingGoalHours,
    weeklyAvailableCapacityHours,
    dailyBreakdown,
    overloadedDays,
    freeDays,
    upcomingHighPriorityTasks,
    hasTaskData: Array.isArray(academicTasks) && academicTasks.length > 0,
  };
}

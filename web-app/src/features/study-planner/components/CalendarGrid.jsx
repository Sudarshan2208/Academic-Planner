import { Icon } from '../../../components/ui/Icon'
import {
  formatTimeDisplay,
  getSessionEndTime,
  getTodayISO,
  parseTimeToMinutes,
} from '../utils/sessionUtils'
import { isWeekendDate } from '../../sleep-settings/utils/sleepUtils'
import { formatMinutesAsDuration } from '../../../utils/taskAdapter'

function SessionCard({
  session,
  isOverlapping,
  hasSleepConflict,
  hasCommitmentConflict,
  taskTitle,
  goalTitle,
  onEdit,
  onDelete,
  onToggleComplete,
}) {
  const endTime = getSessionEndTime(session.startTime, session.durationMinutes)
  const category = session.linkedTaskId
    ? 'is-task'
    : session.linkedGoalId
      ? 'is-goal'
      : 'is-general'

  return (
    <article
      className={`sp-session-card ${category} ${session.completed ? 'is-completed' : ''} ${
        isOverlapping || hasSleepConflict || hasCommitmentConflict ? 'is-overlapping' : ''
      }`}
      onClick={() => onEdit(session)}
      tabIndex={0}
      role="button"
      aria-label={`Edit study session ${session.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onEdit(session)
        }
      }}
    >
      <div className="sp-session-top">
        <span className="sp-session-time font-mono">
          {formatTimeDisplay(session.startTime)} – {formatTimeDisplay(endTime)}
        </span>
        <span className="sp-duration-pill font-mono">
          {formatMinutesAsDuration(session.durationMinutes)}
        </span>
      </div>

      <h4 className="sp-session-title">{session.title}</h4>

      <div className="sp-session-meta">
        {isOverlapping && (
          <span className="badge badge-danger" title="Overlaps with another session">
            Overlap
          </span>
        )}
        {hasCommitmentConflict && (
          <span
            className="badge badge-warning"
            title="Conflicts with a recurring fixed commitment"
          >
            Fixed conflict
          </span>
        )}
        {hasSleepConflict && (
          <span
            className="badge badge-warning"
            title="Conflicts with protected sleep hours"
          >
            Sleep conflict
          </span>
        )}
        {session.completed && <span className="badge badge-success">Done</span>}
        {taskTitle && (
          <span className="sp-link-pill sp-link-task" title={`Task: ${taskTitle}`}>
            {taskTitle}
          </span>
        )}
        {goalTitle && (
          <span className="sp-link-pill sp-link-goal" title={`Goal: ${goalTitle}`}>
            {goalTitle}
          </span>
        )}
      </div>

      <div className="sp-session-actions">
        <button
          type="button"
          className="sp-card-action"
          onClick={(e) => {
            e.stopPropagation()
            onToggleComplete(session.id)
          }}
        >
          <Icon name="check" size={12} />
          {session.completed ? 'Reopen' : 'Done'}
        </button>
        <button
          type="button"
          className="sp-card-action is-danger"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(session.id)
          }}
          aria-label={`Delete ${session.title}`}
        >
          <Icon name="trash" size={12} />
        </button>
      </div>
    </article>
  )
}

export function CalendarGrid({
  days,
  sessions,
  viewMode,
  overlappingIds,
  sleepConflictIds = new Set(),
  commitmentConflictIds = new Set(),
  sleepSettings = null,
  taskMap = {},
  goalMap = {},
  onAddSessionForDay,
  onEditSession,
  onDeleteSession,
  onToggleCompleteSession,
}) {
  const todayISO = getTodayISO()

  return (
    <div
      className={`sp-calendar-grid ${
        viewMode === 'daily' ? 'is-daily' : 'is-weekly'
      }`}
    >
      {days.map((day) => {
        const isPastDay = day.dateStr < todayISO
        const daySessions = sessions
          .filter((s) => s.date === day.dateStr)
          .sort(
            (a, b) =>
              parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
          )
        const totalMins = daySessions.reduce(
          (sum, s) => sum + (Number(s.durationMinutes) || 0),
          0
        )
        const schedule = sleepSettings
          ? isWeekendDate(day.dateStr)
            ? sleepSettings.weekend
            : sleepSettings.weekday
          : null

        return (
          <section
            key={day.dateStr}
            className={`sp-day-column folio-card ${day.isToday ? 'is-today' : ''}`}
            aria-label={day.fullLabel}
          >
            <header className="sp-day-header">
              <div>
                <p className="sp-day-weekday font-mono">{day.weekday}</p>
                <div className="sp-day-date-row">
                  <h3 className="sp-day-number">
                    {day.dayNumber} <span>{day.monthShort}</span>
                  </h3>
                  {day.isToday && <span className="badge badge-primary">Today</span>}
                </div>
              </div>
              {!isPastDay && (
                <button
                  type="button"
                  className="sp-day-add-btn"
                  title={`Add study session on ${day.fullLabel}`}
                  aria-label={`Add study session on ${day.fullLabel}`}
                  onClick={() => onAddSessionForDay(day.dateStr)}
                >
                  <Icon name="plus" size={14} />
                </button>
              )}
            </header>

            <div className="sp-day-meta font-mono">
              <span>{totalMins > 0 ? `${formatMinutesAsDuration(totalMins)} planned` : 'Open day'}</span>
              {schedule && (
                <span className="sp-sleep-tag" title="Protected wake window">
                  <Icon name="moon" size={11} />
                  {schedule.wakeTime}–{schedule.bedtime}
                </span>
              )}
            </div>

            <div className="sp-day-sessions">
              {daySessions.length === 0 ? (
                isPastDay ? (
                  <div className="sp-empty-day-past">Past day</div>
                ) : (
                  <button
                    type="button"
                    className="sp-empty-day-btn"
                    onClick={() => onAddSessionForDay(day.dateStr)}
                  >
                    <Icon name="plus" size={13} />
                    Add block
                  </button>
                )
              ) : (
                daySessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    isOverlapping={overlappingIds.has(session.id)}
                    hasSleepConflict={sleepConflictIds.has(session.id)}
                    hasCommitmentConflict={commitmentConflictIds.has(session.id)}
                    taskTitle={
                      session.linkedTaskId ? taskMap[session.linkedTaskId] : ''
                    }
                    goalTitle={
                      session.linkedGoalId ? goalMap[session.linkedGoalId] : ''
                    }
                    onEdit={onEditSession}
                    onDelete={onDeleteSession}
                    onToggleComplete={onToggleCompleteSession}
                  />
                ))
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}

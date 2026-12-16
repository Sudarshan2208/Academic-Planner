import {
  formatTimeDisplay,
  getSessionEndTime,
  parseTimeToMinutes,
} from '../utils/sessionUtils';

function SessionCard({
  session,
  isOverlapping,
  hasSleepConflict,
  taskTitle,
  goalTitle,
  onEdit,
  onDelete,
  onToggleComplete,
}) {
  const endTime = getSessionEndTime(session.startTime, session.durationMinutes);

  return (
    <article
      className={`sp-session-card ${
        isOverlapping || hasSleepConflict ? 'is-overlapping' : ''
      }`}
      onClick={() => onEdit(session)}
      tabIndex={0}
      role="button"
      aria-label={`Edit study session ${session.title}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(session);
        }
      }}
    >
      <div className="sp-session-top">
        <span className="sp-session-time">
          {formatTimeDisplay(session.startTime)} – {formatTimeDisplay(endTime)}
        </span>
        {isOverlapping && (
          <span className="sp-overlap-badge" title="Overlaps with another session">
            Overlap
          </span>
        )}
        {hasSleepConflict && (
          <span
            className="sp-overlap-badge"
            title="Conflicts with protected sleep hours"
          >
            Sleep Conflict
          </span>
        )}
      </div>

      <h4 className="sp-session-title">{session.title}</h4>

      <div className="sp-session-meta">
        <span className="sp-duration-pill">{session.durationMinutes} min</span>
        {session.completed && (
          <span className="sp-link-pill sp-link-goal">Completed</span>
        )}
        {taskTitle && (
          <span className="sp-link-pill sp-link-task" title={`Task: ${taskTitle}`}>
            Task: {taskTitle}
          </span>
        )}
        {goalTitle && (
          <span className="sp-link-pill sp-link-goal" title={`Goal: ${goalTitle}`}>
            Goal: {goalTitle}
          </span>
        )}
      </div>

      <div className="sp-session-actions">
        <button
          type="button"
          className="sp-card-action"
          onClick={(e) => {
            e.stopPropagation();
            onToggleComplete(session.id);
          }}
        >
          {session.completed ? 'Reopen' : 'Complete'}
        </button>
        <button
          type="button"
          className="sp-card-action"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(session);
          }}
        >
          Edit
        </button>
        <button
          type="button"
          className="sp-card-action is-danger"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(session.id);
          }}
        >
          Delete
        </button>
      </div>
    </article>
  );
}

export function CalendarGrid({
  viewMode,
  days,
  sessions,
  overlappingIds,
  sleepConflictIds = new Set(),
  academicTasks = [],
  personalGoals = [],
  onAddForDate,
  onEditSession,
  onDeleteSession,
  onToggleCompleteSession,
}) {
  const taskMap = new Map(academicTasks.map((t) => [t.id, t.title]));
  const goalMap = new Map(personalGoals.map((g) => [g.id, g.title]));

  return (
    <div
      className={`sp-calendar-grid ${
        viewMode === 'daily' ? 'is-daily' : 'is-weekly'
      }`}
    >
      {days.map((day) => {
        const daySessions = sessions
          .filter((s) => s.date === day.dateStr)
          .sort(
            (a, b) =>
              parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime)
          );

        return (
          <section
            key={day.dateStr}
            className={`sp-day-column ${day.isToday ? 'is-today' : ''}`}
            aria-label={day.fullLabel}
          >
            <header className="sp-day-header">
              <div className="sp-day-title">
                <span className="sp-day-weekday">{day.weekday}</span>
                <span className="sp-day-date">
                  {day.monthShort} {day.dayNumber}
                </span>
              </div>
              <button
                type="button"
                className="sp-add-day-btn"
                onClick={() => onAddForDate(day.dateStr)}
                aria-label={`Add study session on ${day.fullLabel}`}
              >
                + Add
              </button>
            </header>

            <div className="sp-day-body">
              {daySessions.length === 0 ? (
                <div className="sp-empty-day">
                  <p>No sessions scheduled</p>
                </div>
              ) : (
                daySessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    isOverlapping={overlappingIds.has(session.id)}
                    hasSleepConflict={sleepConflictIds.has(session.id)}
                    taskTitle={
                      session.linkedTaskId ? taskMap.get(session.linkedTaskId) : ''
                    }
                    goalTitle={
                      session.linkedGoalId ? goalMap.get(session.linkedGoalId) : ''
                    }
                    onEdit={onEditSession}
                    onDelete={onDeleteSession}
                    onToggleComplete={onToggleCompleteSession}
                  />
                ))
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

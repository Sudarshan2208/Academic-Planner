import { Icon } from '../../../components/ui/Icon'
import { getGoalProgressPercent } from '../utils/goalUtils'
import { formatHours } from '../../../utils/taskAdapter'

export function GoalCard({
  goal,
  loggedHours,
  onEdit,
  onToggleComplete,
  onToggleArchive,
  onDelete,
  onQuickLog,
}) {
  const progressPercent = getGoalProgressPercent(
    loggedHours,
    goal.weeklyTargetHours
  )
  const radius = 26
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - Math.min(100, progressPercent) / 100)

  const priorityTone =
    goal.priority === 'high'
      ? 'danger'
      : goal.priority === 'medium'
        ? 'warning'
        : 'info'

  return (
    <article
      className={`pg-card folio-card ${goal.completed ? 'is-completed' : ''} ${
        goal.archived ? 'is-archived' : ''
      }`}
    >
      <div className="pg-card-head">
        <div className="pg-card-copy">
          <div className="pg-card-badges">
            <span className={`badge badge-${priorityTone}`}>{goal.priority}</span>
            <span
              className={`badge ${
                goal.completed
                  ? 'badge-success'
                  : goal.archived
                    ? ''
                    : 'badge-primary'
              }`}
            >
              {goal.completed ? 'Completed' : goal.archived ? 'Archived' : 'Active'}
            </span>
          </div>
          <h3 className="pg-card-title">{goal.title}</h3>
        </div>

        <div className="pg-ring-wrap" aria-label={`${progressPercent}% weekly progress`}>
          <svg width="64" height="64" viewBox="0 0 64 64">
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke="var(--color-surface-inset)"
              strokeWidth="5"
            />
            <circle
              cx="32"
              cy="32"
              r={radius}
              fill="none"
              stroke={progressPercent >= 100 ? 'var(--color-success)' : 'var(--color-primary)'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform="rotate(-90 32 32)"
              style={{ transition: 'stroke-dashoffset 320ms cubic-bezier(0.22,1,0.36,1)' }}
            />
          </svg>
          <span className="pg-ring-text font-mono">{progressPercent}%</span>
        </div>
      </div>

      {goal.description && <p className="pg-card-desc">{goal.description}</p>}

      <div className="pg-metrics-row">
        <div>
          <span>Logged this week</span>
          <strong className="font-mono">{formatHours(loggedHours)}</strong>
        </div>
        <div>
          <span>Weekly target</span>
          <strong className="font-mono">{formatHours(goal.weeklyTargetHours)}</strong>
        </div>
        <div>
          <span>Target date</span>
          <strong className="font-mono">{goal.targetDate || 'Open'}</strong>
        </div>
      </div>

      <div className="pg-card-actions">
        {!goal.archived && !goal.completed && onQuickLog && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onQuickLog(goal)}
          >
            <Icon name="plus" size={13} />
            Log 1h session
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => onToggleComplete(goal.id)}
        >
          <Icon name="check" size={13} />
          {goal.completed ? 'Reopen' : 'Complete'}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => onEdit(goal)}
          aria-label={`Edit ${goal.title}`}
        >
          <Icon name="edit" size={14} />
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => onToggleArchive(goal.id)}
          aria-label={goal.archived ? 'Unarchive goal' : 'Archive goal'}
        >
          <Icon name="archive" size={14} />
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => onDelete(goal.id)}
          aria-label={`Delete ${goal.title}`}
        >
          <Icon name="trash" size={14} />
        </button>
      </div>
    </article>
  )
}
